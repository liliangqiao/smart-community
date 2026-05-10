package com.serene.order.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 维修工单实体，代表一个维修/报修请求
 * 追踪从提交到完成的完整生命周期，包括分配技师、排程和支付处理
 */
@Entity
@Table(name = "repair_orders")
@Data
public class RepairOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 工单唯一编号（如 "RPR-20240101-001"） */
    private String orderId;
    /** 维修问题的简要标题/摘要 */
    private String title;
    /** 问题的详细描述 */
    private String description;
    /** 需要维修的物业位置 */
    private String location;
    /** 维修类别（如 PLUMBING、ELECTRICAL、APPLIANCE） */
    private String type;

    /** 工单状态：PENDING、ACCEPTED、IN_PROGRESS、COMPLETED、CANCELLED */
    private String status = "PENDING";
    /** 优先级：LOW、NORMAL、HIGH、URGENT */
    private String priority = "NORMAL";

    /** 报修人姓名 */
    private String reporterName;
    /** 报修人电话 */
    private String reporterPhone;
    /** 技师姓名 */
    private String technicianName;
    /** 技师ID */
    private Long technicianId;
    /** 技师电话 */
    private String technicianPhone;

    /** 工单创建时间戳 */
    private LocalDateTime createdAt = LocalDateTime.now();
    /** 工单最后更新时间戳 */
    private LocalDateTime updatedAt;

    /** 技师接单时间戳 */
    private LocalDateTime acceptedAt;
    /** 技师出发时间戳 */
    private LocalDateTime departedAt;
    /** 技师到达时间戳 */
    private LocalDateTime arrivedAt;
    /** 开始维修时间戳 */
    private LocalDateTime startedAt;
    /** 预计完成时间 */
    private LocalDateTime estimatedCompletionTime;
    /** 维修完成时间戳 */
    private LocalDateTime completedAt;

    /** 维修费用 */
    private BigDecimal repairFee;
    /** 维修费用备注 */
    private String repairFeeRemark;
    /** 该维修生成的账单ID */
    private Long repairBillId;
}
