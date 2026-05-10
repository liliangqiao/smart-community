package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 业主实体，代表系统中的业主或住户
 * 存储业主联系信息、房产详情、入住状态和紧急联系人
 *
 * 业主状态值：正常 (active)、欠费 (arrears)、逾期 (overdue)、未激活 (inactive)、已迁出 (moved out)
 * 房产类型：住宅 (residential)、商铺 (commercial)、车位 (parking) 等
 */
@Entity
@Table(name = "owners")
@Data
public class Owner {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String phone;

    @Column(nullable = false)
    private String propertyAddress;

    private String unitNumber;

    private BigDecimal propertyArea;

    private String propertyType; // 住宅/商铺/车位等

    private LocalDateTime checkInDate;

    private String emergencyContact;
    private String emergencyPhone;

    private String remark;

    private Boolean isActive;

    @Column(nullable = false)
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Initializes default values before the entity is persisted.
     */
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (isActive == null) {
            isActive = true;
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
