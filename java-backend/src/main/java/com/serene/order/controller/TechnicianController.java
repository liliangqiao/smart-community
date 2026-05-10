package com.serene.order.controller;

import com.serene.order.entity.Bill;
import com.serene.order.entity.RepairOrder;
import com.serene.order.entity.Technician;
import com.serene.order.entity.User;
import com.serene.order.repository.BillRepository;
import com.serene.order.repository.RepairRepository;
import com.serene.order.repository.TechnicianRepository;
import com.serene.order.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/technicians")
@CrossOrigin(origins = "*")
public class TechnicianController {

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private RepairRepository repairRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    /**
     * Gets all technicians.
     * @return the matching records
     */
    @GetMapping
    public List<Technician> getAllTechnicians() {
        return technicianRepository.findAll();
    }

    /**
     * Creates technician.
     *
     * @param body the request body
     * @return the response payload
     */
    @PostMapping
    public ResponseEntity<?> createTechnician(@RequestBody Map<String, String> body) {
        Technician technician = new Technician();
        technician.setName(body.get("name"));
        technician.setPhone(body.get("phone"));
        technician.setSkills(body.get("skills"));
        technician.setAvatarUrl(body.get("avatarUrl"));
        technician.setWorkload(0);
        technician.setStatus("available");

        String password = body.get("password");
        technician.setPassword(passwordEncoder.encode(password != null && !password.isEmpty() ? password : "123456"));
        return ResponseEntity.ok(technicianRepository.save(technician));
    }

    /**
     * Gets technician stats.
     * @return the response payload
     */
    @GetMapping("/stats")
    public ResponseEntity<?> getTechnicianStats() {
        List<Technician> all = technicianRepository.findAll();

        Map<String, Object> stats = new HashMap<>();
        stats.put("total", all.size());
        stats.put("available", all.stream().filter(t -> "available".equals(t.getStatus())).count());
        stats.put("busy", all.stream().filter(t -> "busy".equals(t.getStatus())).count());
        stats.put("offline", all.stream().filter(t -> "offline".equals(t.getStatus())).count());
        return ResponseEntity.ok(stats);
    }

    /**
     * Updates workload.
     *
     * @param id the target ID
     * @param workload the workload value
     * @return the response payload
     */
    @PutMapping("/{id}/workload")
    public ResponseEntity<Technician> updateWorkload(@PathVariable Long id, @RequestBody Integer workload) {
        return technicianRepository.findById(id)
            .map(technician -> {
                technician.setWorkload(workload);
                return ResponseEntity.ok(technicianRepository.save(technician));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Handles technician login.
     *
     * @param credentials the login credentials
     * @return the response payload
     */
    @PostMapping("/login")
    public ResponseEntity<?> technicianLogin(@RequestBody Map<String, String> credentials) {
        String phone = credentials.get("phone");
        String password = credentials.get("password");

        Optional<Technician> optTech = technicianRepository.findByPhone(phone);
        if (optTech.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("message", "技师不存在"));
        }

        Technician technician = optTech.get();
        if (!passwordEncoder.matches(password, technician.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("message", "密码错误"));
        }

        Map<String, Object> result = new HashMap<>();
        result.put("message", "登录成功");
        result.put("technician", technician);
        return ResponseEntity.ok(result);
    }

    /**
     * Updates technician status.
     *
     * @param id the target ID
     * @param body the request body
     * @return the response payload
     */
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateTechnicianStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return technicianRepository.findById(id)
            .map(technician -> {
                String status = body.get("status");
                if (status == null || (!status.equals("available") && !status.equals("busy") && !status.equals("offline"))) {
                    return ResponseEntity.badRequest().body(Map.of("message", "无效的状态值"));
                }
                technician.setStatus(status);
                return ResponseEntity.ok(technicianRepository.save(technician));
            })
            .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Gets technician orders.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}/orders")
    public ResponseEntity<?> getTechnicianOrders(@PathVariable Long id) {
        if (!technicianRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        List<RepairOrder> orders = repairRepository.findAll().stream()
            .filter(order -> id.equals(order.getTechnicianId()))
            .sorted((a, b) -> {
                String[] orderWeights = {"ASSIGNED", "DEPARTED", "ARRIVED", "IN_REPAIR", "COMPLETED"};
                int idxA = java.util.Arrays.asList(orderWeights).indexOf(a.getStatus());
                int idxB = java.util.Arrays.asList(orderWeights).indexOf(b.getStatus());
                return Integer.compare(idxA, idxB);
            })
            .toList();

        return ResponseEntity.ok(orders);
    }

    /**
     * Updates order status.
     *
     * @param id the target ID
     * @param orderId the order ID
     * @param body the request body
     * @return the response payload
     */
    @PutMapping("/{id}/orders/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable Long id,
            @PathVariable Long orderId,
            @RequestBody Map<String, String> body) {
        Optional<RepairOrder> optOrder = repairRepository.findById(orderId);
        if (optOrder.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        RepairOrder order = optOrder.get();
        if (!id.equals(order.getTechnicianId())) {
            return ResponseEntity.status(403).body(Map.of("message", "无权操作此工单"));
        }

        String status = body.get("status");
        if (status == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "状态不能为空"));
        }

        if ("COMPLETED".equals(status)) {
            String repairFeeStr = body.get("repairFee");
            if (repairFeeStr == null || repairFeeStr.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "请先填写维修费用后再完成工单"));
            }

            BigDecimal repairFee;
            try {
                repairFee = new BigDecimal(repairFeeStr);
            } catch (NumberFormatException ex) {
                return ResponseEntity.badRequest().body(Map.of("message", "维修费用格式不正确"));
            }

            if (repairFee.compareTo(BigDecimal.ZERO) <= 0) {
                return ResponseEntity.badRequest().body(Map.of("message", "维修费用必须大于0"));
            }

            order.setRepairFee(repairFee);
            order.setRepairFeeRemark(body.getOrDefault("repairFeeRemark", ""));
        }

        order.setStatus(status);
        order.setUpdatedAt(LocalDateTime.now());

        switch (status) {
            case "ASSIGNED" -> order.setAcceptedAt(LocalDateTime.now());
            case "DEPARTED" -> order.setDepartedAt(LocalDateTime.now());
            case "ARRIVED" -> order.setArrivedAt(LocalDateTime.now());
            case "IN_REPAIR" -> order.setStartedAt(LocalDateTime.now());
            case "COMPLETED" -> {
                order.setCompletedAt(LocalDateTime.now());
                if (order.getRepairBillId() == null) {
                    Bill repairBill = createRepairBill(order);
                    order.setRepairBillId(repairBill.getId());
                }
            }
            default -> {
            }
        }

        if (body.containsKey("estimatedCompletionTime") && body.get("estimatedCompletionTime") != null && !body.get("estimatedCompletionTime").isBlank()) {
            order.setEstimatedCompletionTime(LocalDateTime.parse(body.get("estimatedCompletionTime")));
        }

        return ResponseEntity.ok(repairRepository.save(order));
    }

    /**
     * Creates repair bill.
     *
     * @param order the repair order
     * @return the operation result
     */
    private Bill createRepairBill(RepairOrder order) {
        User user = userRepository.findByPhone(order.getReporterPhone()).orElse(null);
        String propertyAddress = "";
        BigDecimal propertyArea = BigDecimal.ZERO;

        if (user != null) {
            propertyAddress = buildPropertyAddress(user);
            propertyArea = user.getArea() != null ? user.getArea() : BigDecimal.ZERO;
        }

        Bill bill = new Bill();
        bill.setBillId(generateBillId());
        bill.setOwnerName(order.getReporterName());
        bill.setOwnerPhone(order.getReporterPhone());
        bill.setPropertyAddress(propertyAddress.isBlank() ? (order.getLocation() != null ? order.getLocation() : "维修工单") : propertyAddress);
        bill.setPropertyArea(propertyArea);
        bill.setUnitPrice(BigDecimal.ZERO);
        bill.setPropertyFee(BigDecimal.ZERO);
        bill.setWaterFee(BigDecimal.ZERO);
        bill.setElectricityFee(BigDecimal.ZERO);
        bill.setGasFee(BigDecimal.ZERO);
        bill.setParkingFee(BigDecimal.ZERO);
        bill.setOtherFees(order.getRepairFee());
        bill.setTotalAmount(order.getRepairFee());
        bill.setStatus("PENDING");
        bill.setBillingPeriod(currentBillingPeriod() + "-维修费");
        bill.setDueDate(LocalDateTime.now().plusDays(7));
        bill.setCreatedAt(LocalDateTime.now());
        bill.setUpdatedAt(LocalDateTime.now());
        bill.setOverdueAt(null);
        bill.setOverdueRemark(order.getRepairFeeRemark() == null || order.getRepairFeeRemark().isBlank()
            ? "维修工单费用：" + order.getTitle()
            : "维修工单费用：" + order.getRepairFeeRemark());

        return billRepository.save(bill);
    }

    /**
     * Builds property address.
     *
     * @param user the user
     * @return the resulting string value
     */
    private String buildPropertyAddress(User user) {
        StringBuilder builder = new StringBuilder();
        if (user.getBuilding() != null && !user.getBuilding().isBlank()) {
            builder.append(user.getBuilding().trim());
        }
        if (user.getUnit() != null && !user.getUnit().isBlank()) {
            if (builder.length() > 0) {
                builder.append(' ');
            }
            builder.append(user.getUnit().trim());
        }
        if (user.getRoomNumber() != null && !user.getRoomNumber().isBlank()) {
            if (builder.length() > 0) {
                builder.append(' ');
            }
            builder.append(user.getRoomNumber().trim());
        }
        return builder.toString();
    }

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
        int maxNum = 0;

        for (Bill bill : billRepository.findAll()) {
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
}
