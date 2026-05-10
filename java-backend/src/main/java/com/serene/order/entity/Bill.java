package com.serene.order.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 物业费账单实体
 * 包含明细费用，包括物业费、水费、电费、燃气费、停车费和其他费用
 * 追踪账单周期、支付状态和逾期信息
 */
@Entity
@Table(name = "bills")
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String billId;

    @Column(nullable = false)
    private String ownerName;

    @Column(nullable = false)
    private String ownerPhone;

    @Column(nullable = false)
    private String propertyAddress;

    @Column(nullable = false)
    private BigDecimal propertyArea;

    @Column(nullable = false)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private BigDecimal propertyFee;

    private BigDecimal waterFee;
    private BigDecimal electricityFee;
    private BigDecimal gasFee;
    private BigDecimal parkingFee;
    private BigDecimal otherFees;

    @Column(nullable = false)
    private BigDecimal totalAmount;

    @Column(nullable = false)
    private String status;

    private LocalDateTime dueDate;
    private LocalDateTime paidAt;

    @Column(nullable = false)
    private String billingPeriod;

    @Column(nullable = true)
    private String paymentMethod;

    private LocalDateTime checkInDate;
    private LocalDateTime overdueAt;
    private String overdueRemark;

    @Column(nullable = false)
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Creates a new Bill instance.
     */
    public Bill() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    /**
     * 获取账单唯一标识符
     * @return 账单ID
     */
    public String getBillId() { return billId; }
    /**
     * 设置账单唯一标识符
     * @param billId 账单ID
     */
    public void setBillId(String billId) { this.billId = billId; }
    /**
     * 获取业主姓名
     * @return 业主姓名
     */
    public String getOwnerName() { return ownerName; }
    /**
     * 设置业主姓名
     * @param ownerName 业主姓名
     */
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }
    /**
     * 获取业主电话
     * @return 业主电话
     */
    public String getOwnerPhone() { return ownerPhone; }
    /**
     * 设置业主电话
     * @param ownerPhone 业主电话
     */
    public void setOwnerPhone(String ownerPhone) { this.ownerPhone = ownerPhone; }
    /**
     * 获取物业地址
     * @return 物业地址
     */
    public String getPropertyAddress() { return propertyAddress; }
    /**
     * 设置物业地址
     * @param propertyAddress 物业地址
     */
    public void setPropertyAddress(String propertyAddress) { this.propertyAddress = propertyAddress; }
    /**
     * 获取物业面积（平方米）
     * @return 物业面积
     */
    public BigDecimal getPropertyArea() { return propertyArea; }
    /**
     * 设置物业面积（平方米）
     * @param propertyArea 物业面积
     */
    public void setPropertyArea(BigDecimal propertyArea) { this.propertyArea = propertyArea; }
    /**
     * 获取每平方米单价
     * @return 单价
     */
    public BigDecimal getUnitPrice() { return unitPrice; }
    /**
     * 设置每平方米单价
     * @param unitPrice 单价
     */
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    /**
     * 获取物业费（基础管理费）
     * @return 物业费
     */
    public BigDecimal getPropertyFee() { return propertyFee; }
    /**
     * 设置物业费（基础管理费）
     * @param propertyFee 物业费
     */
    public void setPropertyFee(BigDecimal propertyFee) { this.propertyFee = propertyFee; }
    /**
     * 获取账单周期内的水费
     * @return 水费
     */
    public BigDecimal getWaterFee() { return waterFee; }
    /**
     * 设置账单周期内的水费
     * @param waterFee 水费
     */
    public void setWaterFee(BigDecimal waterFee) { this.waterFee = waterFee; }
    /**
     * 获取账单周期内的电费
     * @return 电费
     */
    public BigDecimal getElectricityFee() { return electricityFee; }
    /**
     * 设置账单周期内的电费
     * @param electricityFee 电费
     */
    public void setElectricityFee(BigDecimal electricityFee) { this.electricityFee = electricityFee; }
    /**
     * 获取账单周期内的燃气费
     * @return 燃气费
     */
    public BigDecimal getGasFee() { return gasFee; }
    /**
     * 设置账单周期内的燃气费
     * @param gasFee 燃气费
     */
    public void setGasFee(BigDecimal gasFee) { this.gasFee = gasFee; }
    /**
     * 获取停车费
     * @return 停车费
     */
    public BigDecimal getParkingFee() { return parkingFee; }
    /**
     * 设置停车费
     * @param parkingFee 停车费
     */
    public void setParkingFee(BigDecimal parkingFee) { this.parkingFee = parkingFee; }
    /**
     * 获取其他杂项费用
     * @return 其他费用
     */
    public BigDecimal getOtherFees() { return otherFees; }
    /**
     * 设置其他杂项费用
     * @param otherFees 其他费用
     */
    public void setOtherFees(BigDecimal otherFees) { this.otherFees = otherFees; }
    /**
     * 获取账单总金额（所有费用之和）
     * @return 总金额
     */
    public BigDecimal getTotalAmount() { return totalAmount; }
    /**
     * 设置账单总金额（所有费用之和）
     * @param totalAmount 总金额
     */
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
    /**
     * 获取账单支付状态
     * @return 状态
     */
    public String getStatus() { return status; }
    /**
     * 设置账单支付状态
     * @param status 状态
     */
    public void setStatus(String status) { this.status = status; }
    /**
     * 获取支付截止日期
     * @return 截止日期
     */
    public LocalDateTime getDueDate() { return dueDate; }
    /**
     * 设置支付截止日期
     * @param dueDate 截止日期
     */
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    /**
     * 获取账单支付时间戳
     * @return 支付时间戳，未支付则返回null
     */
    public LocalDateTime getPaidAt() { return paidAt; }
    /**
     * 设置账单支付时间戳
     * @param paidAt 支付时间戳
     */
    public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }
    /**
     * 获取账单周期（如 "2024-01"）
     * @return 账单周期
     */
    public String getBillingPeriod() { return billingPeriod; }
    /**
     * 设置账单周期（如 "2024-01"）
     * @param billingPeriod 账单周期
     */
    public void setBillingPeriod(String billingPeriod) { this.billingPeriod = billingPeriod; }
    /**
     * 获取记录创建时间戳
     * @return 创建时间戳
     */
    public LocalDateTime getCreatedAt() { return createdAt; }
    /**
     * 设置记录创建时间戳
     * @param createdAt 创建时间戳
     */
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    /**
     * 获取记录最后更新时间戳
     * @return 更新时间戳
     */
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    /**
     * 设置记录最后更新时间戳
     * @param updatedAt 更新时间戳
     */
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    /**
     * 获取使用的支付方式（如 "支付宝"、"微信支付"、"银行转账"）
     * @return 支付方式
     */
    public String getPaymentMethod() { return paymentMethod; }
    /**
     * 设置使用的支付方式
     * @param paymentMethod 支付方式
     */
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    /**
     * 获取业主入住日期
     * @return 入住日期
     */
    public LocalDateTime getCheckInDate() { return checkInDate; }
    /**
     * 设置业主入住日期
     * @param checkInDate 入住日期
     */
    public void setCheckInDate(LocalDateTime checkInDate) { this.checkInDate = checkInDate; }
    /**
     * 获取账单逾期时间戳
     * @return 逾期时间戳
     */
    public LocalDateTime getOverdueAt() { return overdueAt; }
    /**
     * 设置账单逾期时间戳
     * @param overdueAt 逾期时间戳
     */
    public void setOverdueAt(LocalDateTime overdueAt) { this.overdueAt = overdueAt; }
    /**
     * 获取逾期备注
     * @return 逾期备注
     */
    public String getOverdueRemark() { return overdueRemark; }
    /**
     * 设置逾期备注
     * @param overdueRemark 逾期备注
     */
    public void setOverdueRemark(String overdueRemark) { this.overdueRemark = overdueRemark; }
}
