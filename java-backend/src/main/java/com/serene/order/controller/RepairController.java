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
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/**
 * 维修工单管理控制器
 * 提供 /api/repairs 端点，包含按手机号查询、创建工单和状态流转更新功能
 * 处理从PENDING到ASSIGNED、DEPARTED、ARRIVED、IN_REPAIR、COMPLETED的工单生命周期
 */
@RestController
@RequestMapping("/api/repairs")
@CrossOrigin(origins = "*") // 允许前端 React 跨域访问
public class RepairController {

    @Autowired
    private RepairRepository repairRepository;

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Gets all repairs.
     * @return the matching records
     */
    @GetMapping
    public List<RepairOrder> getAllRepairs() {
        return repairRepository.findAll();
    }

    /**
     * Queries by phone.
     *
     * @param phone the phone number
     * @return the matching records
     */
    @GetMapping("/query")
    public List<RepairOrder> queryByPhone(@RequestParam String phone) {
        // 去除手机号中的非数字字符
        String cleanPhone = phone != null ? phone.replaceAll("[^0-9]", "") : "";
        List<RepairOrder> all = repairRepository.findAll();
        // 返回匹配的手机号
        return all.stream()
                .filter(order -> order.getReporterPhone() != null)
                .filter(order -> order.getReporterPhone().replaceAll("[^0-9]", "").equals(cleanPhone))
                .toList();
    }

    /**
     * Creates repair.
     *
     * @param order the repair order
     * @return the operation result
     */
    @PostMapping
    public RepairOrder createRepair(@RequestBody RepairOrder order) {
        return repairRepository.save(order);
    }

    /**
     * Updates repair status.
     *
     * @param id the target ID
     * @param body the request body
     * @return the response payload
     */
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateRepairStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        String newStatus = body.get("status");
        if (newStatus == null) {
            return ResponseEntity.badRequest().body("Missing 'status' field");
        }

        return repairRepository.findById(id)
                .map(order -> {
                    String current = order.getStatus();
                    // 状态流转校验
                    if (!isValidTransition(current, newStatus)) {
                        return ResponseEntity.badRequest()
                                .body("Invalid transition: " + current + " → " + newStatus);
                    }

                    order.setStatus(newStatus);
                    order.setUpdatedAt(LocalDateTime.now());

                    // 根据目标状态记录时间戳
                    switch (newStatus) {
                        case "ASSIGNED":
                            order.setAcceptedAt(LocalDateTime.now());
                            if (body.containsKey("technicianId")) {
                                order.setTechnicianId(Long.parseLong(body.get("technicianId")));
                            }
                            if (body.containsKey("technicianName")) {
                                order.setTechnicianName(body.get("technicianName"));
                            }
                            if (body.containsKey("technicianPhone")) {
                                order.setTechnicianPhone(body.get("technicianPhone"));
                            }
                            break;
                        case "DEPARTED":
                            order.setDepartedAt(LocalDateTime.now());
                            break;
                        case "ARRIVED":
                            order.setArrivedAt(LocalDateTime.now());
                            break;
                        case "IN_REPAIR":
                            order.setStartedAt(LocalDateTime.now());
                            if (body.containsKey("estimatedCompletionTime")) {
                                order.setEstimatedCompletionTime(
                                        LocalDateTime.parse(body.get("estimatedCompletionTime")));
                            }
                            break;
                        case "COMPLETED":
                            order.setCompletedAt(LocalDateTime.now());
                            // 如果有维修费用，则保存
                            if (body.containsKey("repairFee") && body.get("repairFee") != null && !body.get("repairFee").isBlank()) {
                                order.setRepairFee(new BigDecimal(body.get("repairFee")));
                                order.setRepairFeeRemark(body.getOrDefault("repairFeeRemark", ""));
                                // 生成维修账单
                                if (order.getRepairBillId() == null) {
                                    Bill repairBill = createRepairBill(order);
                                    order.setRepairBillId(repairBill.getId());
                                }
                            }
                            // 工单完成，减少技师的工单数，并更新技师状态
                            if (order.getTechnicianId() != null) {
                                technicianRepository.findById(order.getTechnicianId()).ifPresent(tech -> {
                                    if (tech.getWorkload() != null && tech.getWorkload() > 0) {
                                        tech.setWorkload(tech.getWorkload() - 1);
                                    }
                                    // 检查该技师是否还有其他进行中的工单
                                    long activeCount = repairRepository.findAll().stream()
                                            .filter(r -> order.getTechnicianId().equals(r.getTechnicianId()))
                                            .filter(r -> !"COMPLETED".equals(r.getStatus()) && !"PENDING".equals(r.getStatus()))
                                            .count();
                                    if (activeCount == 0) {
                                        tech.setStatus("available");
                                    }
                                    technicianRepository.save(tech);
                                });
                            }
                            break;
                    }

                    return ResponseEntity.ok(repairRepository.save(order));
                })
                .orElse(ResponseEntity.notFound().build());
    }

/**
 * Checks whether valid transition.
 *
 * @param from the source status
 * @param to the target status
 * @return whether the check passes
 */
private boolean isValidTransition(String from, String to) {
        String current = from != null ? from.replace("\"", "").trim() : from;
        if ("PENDING".equals(current)) return "ASSIGNED".equals(to);
        if ("ASSIGNED".equals(current)) return "DEPARTED".equals(to);
        if ("DEPARTED".equals(current)) return "ARRIVED".equals(to);
        if ("ARRIVED".equals(current)) return "IN_REPAIR".equals(to);
        if ("IN_REPAIR".equals(current)) return "COMPLETED".equals(to);
        if ("IN_PROGRESS".equals(current)) return true; // 旧数据可转到任意新状态
        return false;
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
