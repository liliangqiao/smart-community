package com.serene.order.config;

import com.serene.order.entity.Bill;
import com.serene.order.entity.User;
import com.serene.order.repository.BillRepository;
import com.serene.order.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * 定时任务组件，管理自动账单生成和逾期账单检测
 * 作为 Spring 组件运行，通过 @EnableScheduling 启用定时任务
 * 该类处理两个主要功能：
 * 1. 月度账单生成 - 按月计划为所有业主创建待缴费账单
 * 2. 逾期账单检测 - 检测未支付账单并将其标记为逾期，相应更新用户状态
 * 调度器独立运行，一旦配置不需要手动干预
 */
@Component
public class BillScheduler {

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Generates monthly bills.
     */
    @Scheduled(cron = "0 */1 * * * ?")
    public void generateMonthlyBills() {
        System.out.println("开始执行月度账单自动生成任务...");

        try {
            String currentPeriod = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy年M月"));
            List<Bill> allBills = billRepository.findAll();

            java.util.Map<String, Bill> ownerBills = new java.util.LinkedHashMap<>();
            for (Bill bill : allBills) {
                ownerBills.put(bill.getOwnerPhone(), bill);
            }

            int createdCount = 0;
            for (Bill ownerBill : ownerBills.values()) {
                boolean exists = allBills.stream()
                    .anyMatch(b -> b.getOwnerPhone().equals(ownerBill.getOwnerPhone())
                        && currentPeriod.equals(b.getBillingPeriod()));

                if (exists) {
                    continue;
                }

                Bill newBill = createPendingBillFromTemplate(ownerBill, currentPeriod);
                billRepository.save(newBill);
                userRepository.findByPhone(newBill.getOwnerPhone()).ifPresent(this::markUserAsArrears);
                createdCount++;
            }

            System.out.println("月度账单生成完成，共创建 " + createdCount + " 条账单");
        } catch (Exception e) {
            System.err.println("月度账单生成失败: " + e.getMessage());
            e.printStackTrace();
        }
    }

    /**
     * Checks overdue bills.
     */
    @Scheduled(fixedRate = 3000)
    public void checkOverdueBills() {
        System.out.println("开始检查逾期账单...");

        try {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime thirtySecondsAgo = now.minusSeconds(30);
            int overdueCount = 0;

            List<User> arrearsUsers = userRepository.findAll().stream()
                .filter(user -> "USER".equals(user.getRole()))
                .filter(user -> "欠费".equals(user.getStatus()))
                .toList();

            for (User user : arrearsUsers) {
                List<Bill> ownerBills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone());
                Bill latestUnpaidBill = ownerBills.stream()
                    .filter(bill -> !"PAID".equals(bill.getStatus()))
                    .findFirst()
                    .orElse(null);

                if (latestUnpaidBill == null) {
                    createPendingBillForUser(user);
                    continue;
                }
                if ("OVERDUE".equals(latestUnpaidBill.getStatus())) {
                    continue;
                }
                if (latestUnpaidBill.getCreatedAt() == null || !latestUnpaidBill.getCreatedAt().isBefore(thirtySecondsAgo)) {
                    continue;
                }

                latestUnpaidBill.setStatus("OVERDUE");
                latestUnpaidBill.setOverdueAt(now);
                latestUnpaidBill.setOverdueRemark("已停止服务");
                latestUnpaidBill.setUpdatedAt(now);
                billRepository.save(latestUnpaidBill);

                user.setStatus("逾期");
                userRepository.save(user);
                overdueCount++;

                System.out.println("账单 " + latestUnpaidBill.getBillId() + " 已逾期");
            }

            if (overdueCount > 0) {
                System.out.println("逾期检查完成，共更新 " + overdueCount + " 条账单");
            }
        } catch (Exception e) {
            System.err.println("逾期检查失败: " + e.getMessage());
            e.printStackTrace();
        }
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
     * Creates pending bill from template.
     *
     * @param template the template
     * @param billingPeriod the billing period
     * @return the operation result
     */
    private Bill createPendingBillFromTemplate(Bill template, String billingPeriod) {
        Random random = new Random();
        BigDecimal propertyArea = template.getPropertyArea() != null ? template.getPropertyArea() : BigDecimal.ZERO;
        BigDecimal unitPrice = template.getUnitPrice() != null ? template.getUnitPrice() : BigDecimal.ZERO;
        BigDecimal propertyFee = propertyArea.multiply(unitPrice);
        BigDecimal waterFee = BigDecimal.valueOf(random.nextInt(31) + 10);
        BigDecimal electricityFee = BigDecimal.valueOf(random.nextInt(51) + 20);
        BigDecimal gasFee = BigDecimal.valueOf(random.nextInt(21) + 5);
        BigDecimal parkingFee = BigDecimal.valueOf(random.nextInt(201) + 100);
        BigDecimal otherFees = BigDecimal.valueOf(random.nextInt(31));

        Bill newBill = new Bill();
        newBill.setBillId(generateBillId());
        newBill.setOwnerName(template.getOwnerName());
        newBill.setOwnerPhone(template.getOwnerPhone());
        newBill.setPropertyAddress(template.getPropertyAddress());
        newBill.setPropertyArea(propertyArea);
        newBill.setUnitPrice(unitPrice);
        newBill.setPropertyFee(propertyFee);
        newBill.setWaterFee(waterFee);
        newBill.setElectricityFee(electricityFee);
        newBill.setGasFee(gasFee);
        newBill.setParkingFee(parkingFee);
        newBill.setOtherFees(otherFees);
        newBill.setTotalAmount(propertyFee.add(waterFee).add(electricityFee).add(gasFee).add(parkingFee).add(otherFees));
        newBill.setStatus("PENDING");
        newBill.setBillingPeriod(billingPeriod);
        newBill.setDueDate(LocalDateTime.now().plusDays(15));
        newBill.setCreatedAt(LocalDateTime.now());
        newBill.setUpdatedAt(LocalDateTime.now());
        newBill.setOverdueRemark(null);
        newBill.setOverdueAt(null);
        newBill.setCheckInDate(template.getCheckInDate());
        return newBill;
    }

    /**
     * Creates pending bill for user.
     *
     * @param user the user
     */
    private void createPendingBillForUser(User user) {
        if (user.getPhone() == null || user.getPhone().isBlank()) {
            return;
        }

        List<Bill> bills = billRepository.findByOwnerPhoneOrderByCreatedAtDesc(user.getPhone());
        boolean hasOpenBill = bills.stream().anyMatch(bill -> !"PAID".equals(bill.getStatus()));
        if (hasOpenBill) {
            return;
        }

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
        bill.setPropertyAddress(String.join(" ", parts));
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
        bill.setBillingPeriod(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy年M月")));
        bill.setDueDate(LocalDateTime.now().plusDays(15));
        bill.setCreatedAt(LocalDateTime.now());
        bill.setUpdatedAt(LocalDateTime.now());
        bill.setOverdueRemark(null);
        bill.setOverdueAt(null);
        bill.setCheckInDate(user.getCheckInDate());

        billRepository.save(bill);
        System.out.println("用户 " + user.getUsername() + " 为欠费状态，已自动补建账单");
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
                    String numStr = bill.getBillId().substring(prefix.length());
                    int num = Integer.parseInt(numStr);
                    if (num > maxNum) {
                        maxNum = num;
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }

        return String.format("%s%03d", prefix, maxNum + 1);
    }
}
