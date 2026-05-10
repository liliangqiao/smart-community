package com.serene.order.controller;

import com.serene.order.dto.BillGenerateRequest;
import com.serene.order.entity.Bill;
import com.serene.order.entity.User;
import com.serene.order.repository.BillRepository;
import com.serene.order.repository.UserRepository;
import com.serene.order.util.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/bills")
@CrossOrigin(origins = "*")
public class BillController {

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtUtil jwtUtil;

    /**
     * Handles current billing period.
     * @return the resulting string value
     */
    private String currentBillingPeriod() {
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy年M月"));
    }

    /**
     * Generates bill ID.
     * @return the resulting string value
     */
    private String generateBillId() {
        String yyyyMM = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMM"));
        String prefix = "BILL-" + yyyyMM + "-";

        List<Bill> allBills = billRepository.findAll();
        int maxNum = 0;
        for (Bill bill : allBills) {
            if (bill.getBillId() != null && bill.getBillId().startsWith(prefix)) {
                try {
                    int num = Integer.parseInt(bill.getBillId().substring(prefix.length()));
                    maxNum = Math.max(maxNum, num);
                } catch (NumberFormatException ignored) {
                }
            }
        }

        return String.format("%s%03d", prefix, maxNum + 1);
    }

    /**
     * Handles normalize value.
     *
     * @param value the input value
     * @return the resulting string value
     */
    private String normalizeValue(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", "");
    }

    /**
     * Checks whether current user matches.
     *
     * @param bill the bill
     * @param user the user
     * @return whether the check passes
     */
    private boolean matchesCurrentUser(Bill bill, User user) {
        String billPhone = normalizeValue(bill.getOwnerPhone());
        String userPhone = normalizeValue(user.getPhone());
        String billName = normalizeValue(bill.getOwnerName());
        String fullName = normalizeValue(user.getFullName());
        String username = normalizeValue(user.getUsername());

        boolean phoneMatched = !userPhone.isEmpty() && userPhone.equals(billPhone);
        boolean nameMatched = (!fullName.isEmpty() && fullName.equals(billName))
            || (!username.isEmpty() && username.equals(billName));

        return phoneMatched && nameMatched;
    }

    /**
     * Checks whether the caller can access bill.
     *
     * @param user the user
     * @param bill the bill
     * @return whether the check passes
     */
    private boolean canAccessBill(User user, Bill bill) {
        if (user == null) {
            return false;
        }
        if ("ADMIN".equals(user.getRole()) || "MANAGER".equals(user.getRole())) {
            return true;
        }
        return "USER".equals(user.getRole()) && matchesCurrentUser(bill, user);
    }

    /**
     * Gets current user from token.
     *
     * @param authorizationHeader the authorization header
     * @return the operation result
     */
    private User getCurrentUserFromToken(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return null;
        }

        String token = authorizationHeader.substring(7);
        if (!jwtUtil.validateToken(token)) {
            return null;
        }

        return userRepository.findByUsername(jwtUtil.extractUsername(token)).orElse(null);
    }

    /**
     * Builds property address.
     *
     * @param user the user
     * @return the resulting string value
     */
    private String buildPropertyAddress(User user) {
        List<String> parts = new ArrayList<>();
        if (user.getBuilding() != null && !user.getBuilding().isBlank()) {
            parts.add(user.getBuilding().trim());
        }
        if (user.getUnit() != null && !user.getUnit().isBlank()) {
            parts.add(user.getUnit().trim());
        }
        if (user.getRoomNumber() != null && !user.getRoomNumber().isBlank()) {
            parts.add(user.getRoomNumber().trim());
        }
        return String.join(" ", parts);
    }

    /**
     * Marks user as arrears.
     *
     * @param user the user
     */
    private void markUserAsArrears(User user) {
        if (user != null && "USER".equals(user.getRole())) {
            user.setStatus("欠费");
            userRepository.save(user);
        }
    }

    /**
     * Marks bill as overdue.
     *
     * @param bill the bill
     * @param overdueTime the overdue timestamp
     */
    private void markBillAsOverdue(Bill bill, LocalDateTime overdueTime) {
        bill.setStatus("OVERDUE");
        bill.setOverdueAt(overdueTime);
        bill.setOverdueRemark("已停止服务");
        bill.setUpdatedAt(overdueTime);
        billRepository.save(bill);
    }

    /**
     * Creates pending bill for user.
     *
     * @param user the user
     * @param billingPeriod the billing period
     * @return the operation result
     */
    private Bill createPendingBillForUser(User user, String billingPeriod) {
        Random random = new Random();
        BigDecimal area = user.getArea() != null ? user.getArea() : BigDecimal.ZERO;
        BigDecimal rate = user.getRate() != null ? user.getRate() : BigDecimal.ZERO;
        BigDecimal propertyFee = area.multiply(rate);
        BigDecimal waterFee = BigDecimal.valueOf(random.nextInt(31) + 10);
        BigDecimal electricityFee = BigDecimal.valueOf(random.nextInt(51) + 20);
        BigDecimal gasFee = BigDecimal.valueOf(random.nextInt(21) + 5);
        BigDecimal parkingFee = BigDecimal.valueOf(random.nextInt(201) + 100);
        BigDecimal otherFees = BigDecimal.valueOf(random.nextInt(31));

        Bill bill = new Bill();
        bill.setBillId(generateBillId());
        bill.setOwnerName(user.getFullName() != null ? user.getFullName() : user.getUsername());
        bill.setOwnerPhone(user.getPhone());
        bill.setPropertyAddress(buildPropertyAddress(user));
        bill.setPropertyArea(area);
        bill.setUnitPrice(rate);
        bill.setPropertyFee(propertyFee);
        bill.setWaterFee(waterFee);
        bill.setElectricityFee(electricityFee);
        bill.setGasFee(gasFee);
        bill.setParkingFee(parkingFee);
        bill.setOtherFees(otherFees);
        bill.setTotalAmount(propertyFee.add(waterFee).add(electricityFee).add(gasFee).add(parkingFee).add(otherFees));
        bill.setStatus("PENDING");
        bill.setBillingPeriod(billingPeriod);
        bill.setDueDate(LocalDateTime.now().plusDays(15));
        bill.setCreatedAt(LocalDateTime.now());
        bill.setUpdatedAt(LocalDateTime.now());
        bill.setCheckInDate(user.getCheckInDate());
        bill.setOverdueAt(null);
        bill.setOverdueRemark(null);
        return billRepository.save(bill);
    }

    /**
     * Ensures pending bill for user.
     *
     * @param user the user
     * @return the operation result
     */
    private Bill ensurePendingBillForUser(User user) {
        List<Bill> matchedBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone()).stream()
            .filter(bill -> matchesCurrentUser(bill, user))
            .toList();

        Bill latestOpenBill = matchedBills.stream()
            .filter(bill -> !"PAID".equals(bill.getStatus()))
            .findFirst()
            .orElse(null);

        if (latestOpenBill != null) {
            return latestOpenBill;
        }

        return createPendingBillForUser(user, currentBillingPeriod());
    }

    /**
     * Builds payment session.
     *
     * @param bill the bill
     * @param paymentMethod the payment method
     * @return the assembled result data
     */
    private Map<String, Object> buildPaymentSession(Bill bill, String paymentMethod) {
        Map<String, Object> session = new LinkedHashMap<>();
        String sessionId = "PAY-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(15);

        session.put("sessionId", sessionId);
        session.put("billId", bill.getId());
        session.put("billNo", bill.getBillId());
        session.put("paymentMethod", paymentMethod);
        session.put("amount", bill.getTotalAmount());
        session.put("ownerName", bill.getOwnerName());
        session.put("propertyAddress", bill.getPropertyAddress());
        session.put("expiresAt", expiresAt);
        session.put("payUrl", "https://pay.smartcommunity.local/checkout/" + sessionId);
        session.put("qrCodeText", "SC_PAY|" + sessionId + "|" + bill.getBillId() + "|" + bill.getTotalAmount());
        return session;
    }

    /**
     * Gets all bills.
     *
     * @param page the page index
     * @param size the page size
     * @param search the search keyword
     * @return the response payload
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllBills(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        Page<Bill> billsPage = billRepository.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));

        List<Bill> bills = billsPage.getContent();
        if (search != null && !search.isEmpty()) {
            bills = bills.stream()
                .filter(b -> b.getOwnerName().contains(search)
                    || b.getOwnerPhone().contains(search)
                    || (b.getPropertyAddress() != null && b.getPropertyAddress().contains(search)))
                .toList();
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("content", bills);
        result.put("totalElements", billsPage.getTotalElements());
        result.put("totalPages", billsPage.getTotalPages());
        return ResponseEntity.ok(result);
    }

    /**
     * Gets bill by ID.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}")
    public ResponseEntity<Bill> getBillById(@PathVariable Long id) {
        return billRepository.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Queries by phone.
     *
     * @param phone the phone number
     * @return the matching records
     */
    @GetMapping("/query")
    public List<Bill> queryByPhone(@RequestParam String phone) {
        String cleanPhone = phone != null ? phone.replaceAll("[^0-9]", "") : "";
        return billRepository.findByOwnerPhoneOrderByCreatedAtDesc(cleanPhone);
    }

    /**
     * 获取当前登录业主的账单列表
     * @param authorizationHeader Bearer token认证头
     * @return 当前用户的账单列表，无权访问返回错误
     */
    @GetMapping("/current")
    public ResponseEntity<?> getMyBills(@RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        User currentUser = getCurrentUserFromToken(authorizationHeader);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "请先登录后查看账单"));
        }
        if (!"USER".equals(currentUser.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "当前账号无权查看业主账单"));
        }

        List<Bill> matchedBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(currentUser.getPhone()).stream()
            .filter(bill -> matchesCurrentUser(bill, currentUser))
            .toList();

        return ResponseEntity.ok(matchedBills);
    }

    /**
     * Gets bill by user ID.
     *
     * @param userId the user ID
     * @return the response payload
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getBillByUserId(@PathVariable Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        if (user.getBuilding() != null && !user.getBuilding().isEmpty()) {
            Map<String, Object> result = new HashMap<>();
            result.put("ownerName", user.getFullName() != null ? user.getFullName() : user.getUsername());
            result.put("ownerPhone", user.getPhone());
            result.put("propertyAddress", buildPropertyAddress(user));
            result.put("propertyArea", user.getArea());
            result.put("unitPrice", user.getRate());
            result.put("status", user.getStatus());
            result.put("building", user.getBuilding());
            result.put("unit", user.getUnit());
            result.put("roomNumber", user.getRoomNumber());
            result.put("area", user.getArea());
            result.put("rate", user.getRate());
            result.put("source", "users");
            return ResponseEntity.ok(result);
        }

        if (user.getPhone() != null) {
            List<Bill> bills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone()).stream()
                .filter(bill -> matchesCurrentUser(bill, user))
                .toList();
            if (!bills.isEmpty()) {
                Bill bill = bills.get(0);
                Map<String, Object> result = new HashMap<>();
                result.put("ownerName", bill.getOwnerName());
                result.put("ownerPhone", bill.getOwnerPhone());
                result.put("propertyAddress", bill.getPropertyAddress());
                result.put("propertyArea", bill.getPropertyArea());
                result.put("unitPrice", bill.getUnitPrice());
                result.put("status", bill.getStatus());
                result.put("source", "bills");
                return ResponseEntity.ok(result);
            }
        }

        return ResponseEntity.notFound().build();
    }

    /**
     * Saves user property info.
     *
     * @param userId the user ID
     * @param data the request data
     * @return the response payload
     */
    @PostMapping("/user/{userId}")
    public ResponseEntity<Map<String, Object>> saveUserPropertyInfo(@PathVariable Long userId, @RequestBody Map<String, Object> data) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        String building = data.get("building") != null ? data.get("building").toString() : "";
        String unit = data.get("unit") != null ? data.get("unit").toString() : "";
        String roomNumber = data.get("roomNumber") != null ? data.get("roomNumber").toString() : "";
        String areaStr = data.get("area") != null ? data.get("area").toString() : "0";
        String rateStr = data.get("rate") != null ? data.get("rate").toString() : "0";

        user.setBuilding(building);
        user.setUnit(unit);
        user.setRoomNumber(roomNumber);
        user.setArea(areaStr.isEmpty() ? BigDecimal.ZERO : new BigDecimal(areaStr));
        user.setRate(rateStr.isEmpty() ? BigDecimal.valueOf(3.5) : new BigDecimal(rateStr));
        user.setStatus("欠费");
        user.setRole(data.containsKey("role") ? data.get("role").toString() : "USER");
        userRepository.save(user);

        Bill pendingBill = ensurePendingBillForUser(user);

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("message", "房产信息保存成功");
        result.put("user", user);
        result.put("bill", pendingBill);
        return ResponseEntity.ok(result);
    }

    /**
     * 为指定业主生成月度账单
     * @param ownerId 业主用户ID
     * @param data 可选，包含billingPeriod和checkInDate
     * @return 生成成功返回账单信息，如已有同期间未支付账单则返回现有账单
     */
    @PostMapping("/owner/{ownerId}")
    public ResponseEntity<?> generateBillForOwner(@PathVariable Long ownerId, @RequestBody(required = false) Map<String, String> data) {
        User user = userRepository.findById(ownerId).orElse(null);
        if (user == null || !"USER".equals(user.getRole())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("success", false, "message", "业主不存在"));
        }

        String billingPeriod = data != null
            ? data.getOrDefault("billingPeriod", currentBillingPeriod())
            : currentBillingPeriod();
        String checkInDateStr = data != null ? data.get("checkInDate") : null;

        List<Bill> ownerBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone()).stream()
            .filter(bill -> matchesCurrentUser(bill, user))
            .toList();

        Bill samePeriodBill = ownerBills.stream()
            .filter(bill -> billingPeriod.equals(bill.getBillingPeriod()) && !"PAID".equals(bill.getStatus()))
            .findFirst()
            .orElse(null);

        Bill bill = samePeriodBill != null ? samePeriodBill : createPendingBillForUser(user, billingPeriod);
        if (checkInDateStr != null && !checkInDateStr.isEmpty()) {
            bill.setCheckInDate(LocalDateTime.parse(checkInDateStr));
            bill.setUpdatedAt(LocalDateTime.now());
            bill = billRepository.save(bill);
        }

        markUserAsArrears(user);
        return ResponseEntity.ok(Map.of("success", true, "message", "账单生成成功", "bill", bill));
    }

    /**
     * Generates bill.
     *
     * @param request the request payload
     * @return the operation result
     */
    @PostMapping("/generate")
    public Bill generateBill(@RequestBody BillGenerateRequest request) {
        BigDecimal waterFee = request.getWaterFee() != null ? request.getWaterFee() : BigDecimal.ZERO;
        BigDecimal electricityFee = request.getElectricityFee() != null ? request.getElectricityFee() : BigDecimal.ZERO;
        BigDecimal gasFee = request.getGasFee() != null ? request.getGasFee() : BigDecimal.ZERO;
        BigDecimal parkingFee = request.getParkingFee() != null ? request.getParkingFee() : BigDecimal.ZERO;
        BigDecimal otherFees = request.getOtherFees() != null ? request.getOtherFees() : BigDecimal.ZERO;
        BigDecimal propertyFee = request.getPropertyArea().multiply(request.getUnitPrice());

        Bill bill = new Bill();
        bill.setBillId(generateBillId());
        bill.setOwnerName(request.getOwnerName());
        bill.setOwnerPhone(request.getOwnerPhone());
        bill.setPropertyAddress(request.getPropertyAddress());
        bill.setPropertyArea(request.getPropertyArea());
        bill.setUnitPrice(request.getUnitPrice());
        bill.setPropertyFee(propertyFee);
        bill.setWaterFee(waterFee);
        bill.setElectricityFee(electricityFee);
        bill.setGasFee(gasFee);
        bill.setParkingFee(parkingFee);
        bill.setOtherFees(otherFees);
        bill.setTotalAmount(propertyFee.add(waterFee).add(electricityFee).add(gasFee).add(parkingFee).add(otherFees));
        bill.setStatus("PENDING");
        bill.setBillingPeriod(request.getBillingPeriod());
        bill.setDueDate(LocalDateTime.now().plusDays(15));
        bill.setCreatedAt(LocalDateTime.now());
        bill.setUpdatedAt(LocalDateTime.now());
        bill.setOverdueAt(null);
        bill.setOverdueRemark(null);

        Bill savedBill = billRepository.save(bill);
        userRepository.findByPhone(savedBill.getOwnerPhone()).ifPresent(this::markUserAsArrears);
        return savedBill;
    }

    /**
     * Creates payment session.
     *
     * @param id the target ID
     * @param data the request data
     * @param authorizationHeader the authorization header
     * @return the response payload
     */
    @PostMapping("/{id}/payment-session")
    public ResponseEntity<?> createPaymentSession(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> data,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        User currentUser = getCurrentUserFromToken(authorizationHeader);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "请先登录后发起支付"));
        }

        Bill bill = billRepository.findById(id).orElse(null);
        if (bill == null) {
            return ResponseEntity.notFound().build();
        }
        if (!canAccessBill(currentUser, bill)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "当前账号无权支付该账单"));
        }
        if ("PAID".equals(bill.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "该账单已完成支付"));
        }

        String paymentMethod = data != null && data.get("paymentMethod") != null
            ? data.get("paymentMethod").toString()
            : "微信支付";

        return ResponseEntity.ok(buildPaymentSession(bill, paymentMethod));
    }

    /**
     * Updates bill.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PutMapping("/{id}")
    public ResponseEntity<Bill> updateBill(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        return billRepository.findById(id)
            .map(bill -> {
                if (data.containsKey("ownerName")) bill.setOwnerName(data.get("ownerName").toString());
                if (data.containsKey("ownerPhone")) bill.setOwnerPhone(data.get("ownerPhone").toString());
                if (data.containsKey("propertyAddress")) bill.setPropertyAddress(data.get("propertyAddress").toString());
                if (data.containsKey("propertyArea")) bill.setPropertyArea(new BigDecimal(data.get("propertyArea").toString()));
                if (data.containsKey("unitPrice")) bill.setUnitPrice(new BigDecimal(data.get("unitPrice").toString()));
                if (data.containsKey("status")) bill.setStatus(data.get("status").toString());
                if (data.containsKey("propertyFee")) bill.setPropertyFee(new BigDecimal(data.get("propertyFee").toString()));
                if (data.containsKey("waterFee")) bill.setWaterFee(new BigDecimal(data.get("waterFee").toString()));
                if (data.containsKey("electricityFee")) bill.setElectricityFee(new BigDecimal(data.get("electricityFee").toString()));
                if (data.containsKey("gasFee")) bill.setGasFee(new BigDecimal(data.get("gasFee").toString()));
                if (data.containsKey("parkingFee")) bill.setParkingFee(new BigDecimal(data.get("parkingFee").toString()));
                if (data.containsKey("otherFees")) bill.setOtherFees(new BigDecimal(data.get("otherFees").toString()));
                if (data.containsKey("dueDate") && data.get("dueDate") != null) bill.setDueDate(LocalDateTime.parse(data.get("dueDate").toString()));
                if (data.containsKey("checkInDate") && data.get("checkInDate") != null) bill.setCheckInDate(LocalDateTime.parse(data.get("checkInDate").toString()));
                if (data.containsKey("createdAt") && data.get("createdAt") != null) bill.setCreatedAt(LocalDateTime.parse(data.get("createdAt").toString()));
                if (data.containsKey("overdueAt") && data.get("overdueAt") != null && !data.get("overdueAt").toString().isBlank()) {
                    bill.setOverdueAt(LocalDateTime.parse(data.get("overdueAt").toString()));
                }
                if (data.containsKey("overdueRemark")) {
                    Object remark = data.get("overdueRemark");
                    bill.setOverdueRemark(remark == null ? null : remark.toString());
                }

                BigDecimal propertyFee = bill.getPropertyFee() != null ? bill.getPropertyFee() : BigDecimal.ZERO;
                BigDecimal waterFee = bill.getWaterFee() != null ? bill.getWaterFee() : BigDecimal.ZERO;
                BigDecimal electricityFee = bill.getElectricityFee() != null ? bill.getElectricityFee() : BigDecimal.ZERO;
                BigDecimal gasFee = bill.getGasFee() != null ? bill.getGasFee() : BigDecimal.ZERO;
                BigDecimal parkingFee = bill.getParkingFee() != null ? bill.getParkingFee() : BigDecimal.ZERO;
                BigDecimal otherFees = bill.getOtherFees() != null ? bill.getOtherFees() : BigDecimal.ZERO;

                bill.setTotalAmount(propertyFee.add(waterFee).add(electricityFee).add(gasFee).add(parkingFee).add(otherFees));
                bill.setUpdatedAt(LocalDateTime.now());
                return ResponseEntity.ok(billRepository.save(bill));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Handles pay bill.
     *
     * @param id the target ID
     * @param data the request data
     * @param authorizationHeader the authorization header
     * @return the response payload
     */
    @PutMapping("/{id}/pay")
    public ResponseEntity<?> payBill(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> data,
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        User currentUser = getCurrentUserFromToken(authorizationHeader);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "请先登录后支付"));
        }

        return billRepository.findById(id)
            .map(bill -> {
                if (!canAccessBill(currentUser, bill)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "当前账号无权支付该账单"));
                }
                if ("PAID".equals(bill.getStatus())) {
                    return ResponseEntity.badRequest().body(Map.of("message", "该账单已完成支付"));
                }

                String previousStatus = bill.getStatus();
                String paymentMethod = data != null && data.containsKey("paymentMethod") ? data.get("paymentMethod").toString() : null;

                bill.setStatus("PAID");
                bill.setPaidAt(LocalDateTime.now());
                bill.setUpdatedAt(LocalDateTime.now());
                if (paymentMethod != null) {
                    bill.setPaymentMethod(paymentMethod);
                }

                Bill savedBill = billRepository.save(bill);
                userRepository.findByPhone(bill.getOwnerPhone()).ifPresent(user -> {
                    if (!"USER".equals(user.getRole())) {
                        return;
                    }

                    if ("OVERDUE".equals(previousStatus)) {
                        user.setStatus("欠费");
                        userRepository.save(user);
                        createPendingBillForUser(user, currentBillingPeriod());
                    } else {
                        user.setStatus("正常");
                        userRepository.save(user);
                    }
                });

                return ResponseEntity.ok(savedBill);
            })
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Deletes bill.
     *
     * @param id the target ID
     * @return the response payload
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBill(@PathVariable Long id) {
        if (!billRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        billRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "删除成功"));
    }

    /**
     * Generates monthly bills.
     * @return the response payload
     */
    @PostMapping("/generate-monthly")
    public ResponseEntity<Map<String, Object>> generateMonthlyBills() {
        List<User> users = userRepository.findAll().stream()
            .filter(user -> "USER".equals(user.getRole()))
            .filter(user -> user.getPhone() != null && !user.getPhone().isBlank())
            .collect(Collectors.toList());

        String billingPeriod = currentBillingPeriod();
        List<Bill> generated = new ArrayList<>();

        for (User user : users) {
            List<Bill> existingBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone()).stream()
                .filter(bill -> matchesCurrentUser(bill, user))
                .filter(bill -> billingPeriod.equals(bill.getBillingPeriod()) && !"PAID".equals(bill.getStatus()))
                .toList();

            Bill bill = existingBills.isEmpty() ? createPendingBillForUser(user, billingPeriod) : existingBills.get(0);
            generated.add(bill);
            markUserAsArrears(user);
        }

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "成功生成 " + generated.size() + " 条账单",
            "bills", generated
        ));
    }

    /**
     * Checks overdue bills.
     * @return the response payload
     */
    @PostMapping("/check-overdue")
    public ResponseEntity<Map<String, Object>> checkOverdueBills() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime thirtySecondsAgo = now.minusSeconds(30);

        List<User> arrearsUsers = userRepository.findAll().stream()
            .filter(user -> "USER".equals(user.getRole()))
            .filter(user -> "欠费".equals(user.getStatus()))
            .collect(Collectors.toList());

        int updatedCount = 0;
        for (User user : arrearsUsers) {
            List<Bill> ownerBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone()).stream()
                .filter(bill -> matchesCurrentUser(bill, user))
                .toList();

            Bill latestUnpaidBill = ownerBills.stream()
                .filter(ownerBill -> !"PAID".equals(ownerBill.getStatus()))
                .findFirst()
                .orElse(null);

            if (latestUnpaidBill == null) {
                ensurePendingBillForUser(user);
                continue;
            }
            if ("OVERDUE".equals(latestUnpaidBill.getStatus())) {
                continue;
            }
            if (latestUnpaidBill.getCreatedAt() == null || !latestUnpaidBill.getCreatedAt().isBefore(thirtySecondsAgo)) {
                continue;
            }

            markBillAsOverdue(latestUnpaidBill, now);
            user.setStatus("逾期");
            userRepository.save(user);
            updatedCount++;
        }

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "检查完成",
            "updatedCount", updatedCount,
            "overdueBills", updatedCount
        ));
    }
}
