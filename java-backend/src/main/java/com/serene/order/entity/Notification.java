package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 通知实体，代表发送给用户的系统通知
 * 类型包括 BILL（账单）、REPAIR（维修工单）和 SYSTEM（系统）通知
 */
@Entity
@Table(name = "notifications")
@Data
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userPhone; // 关联用户手机号

    @Column(nullable = false)
    private String title; // 通知标题

    @Column(length = 1000)
    private String content; // 通知内容

    private String type = "BILL"; // 通知类型：BILL-账单, REPAIR-维修, SYSTEM-系统

    private Boolean isRead = false; // 是否已读

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
