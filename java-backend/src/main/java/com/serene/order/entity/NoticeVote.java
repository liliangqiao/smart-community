package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 公告投票实体，追踪用户对公告的投票（点赞/差评）
 */
@Entity
@Table(name = "notice_votes")
@Data
public class NoticeVote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long noticeId;
    private Long userId;
    private String voteType; // "LIKE" or "DISLIKE"
    private LocalDateTime votedAt = LocalDateTime.now();
}