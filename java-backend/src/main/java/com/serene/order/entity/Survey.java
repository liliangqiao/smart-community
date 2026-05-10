package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 调查问卷实体，代表用户可以参与的调查或投票
 * 追踪参与人数、截止日期和状态（进行中 = in progress）
 */
@Entity
@Table(name = "surveys")
@Data
public class Survey {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    @Column(columnDefinition = "TEXT")
    private String description;
    private String author;
    private Integer participants = 0;
    private Integer targetParticipants = 100;
    private LocalDateTime deadline;
    private String status = "进行中";
    private String priority = "NORMAL";
    private LocalDateTime createdAt = LocalDateTime.now();
}