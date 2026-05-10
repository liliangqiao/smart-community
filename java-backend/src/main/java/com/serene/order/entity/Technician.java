package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * 技师实体，代表可被分配维修工单的维修技师
 * 追踪技能、当前工作量和可用状态
 */
@Entity
@Table(name = "technicians")
@Data
public class Technician {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String avatarUrl;

    private String skills; // 技能列表，存为逗号分隔的字符串

    @Column(nullable = false)
    private Integer workload = 0; // 当前工单数，默认0

    @Column(nullable = false)
    private String status = "available"; // available/busy/offline

    private String phone;

    private String password; // 技师登录密码 (可选)
}
