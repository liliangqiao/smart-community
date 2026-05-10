package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 公告浏览记录实体，追踪哪些用户浏览了哪些公告
 * 用于追踪公告的阅读量和参与度
 */
@Entity
@Table(name = "notice_views")
@Data
public class NoticeView {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long noticeId;
    private Long userId;
    private LocalDateTime viewedAt = LocalDateTime.now();
}