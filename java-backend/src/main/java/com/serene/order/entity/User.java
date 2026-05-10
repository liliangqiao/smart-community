package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 物业管理系统中的用户实体
 * 用户可以有不同的角色：ADMIN、MANAGER、TECHNICIAN 或普通 USER
 *
 * <p>业主相关字段（building、unit、roomNumber、area等）在用户为业主时使用</p>
 *
 * <p>角色值：ADMIN、MANAGER、TECHNICIAN、USER</p>
 * <p>状态值：正常 (active)、欠费 (arrears)、逾期 (overdue)、未激活 (inactive)、已迁出 (moved out)</p>
 */
@Entity
@Table(name = "users")
@Data
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    private String fullName;
    private String role; // ADMIN, MANAGER, TECHNICIAN, USER
    private String phone;
    private String avatarUrl;

    // 业主相关字段
    private String building;        // 楼栋
    private String unit;            // 单元
    private String roomNumber;      // 房号
    private BigDecimal area;        // 面积
    private BigDecimal rate;        // 单价（元/m²·月）
    private String status;          // 业主状态：正常/欠费/逾期/未激活/已迁出
    private LocalDateTime checkInDate;  // 入住时间
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Initializes default values before the entity is persisted.
     */
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) {
            status = "正常";
        }
    }

    /**
     * Refreshes audit fields before the entity is updated.
     */
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
