package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 公告实体，代表系统中的公告或通知
 * 支持置顶、点赞/差评投票和浏览计数
 */
@Entity
@Table(name = "notices")
@Data
public class Notice {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    @Column(columnDefinition = "TEXT")
    private String content;
    private String author;
    private Boolean isPinned = false;
    private LocalDateTime publishDate = LocalDateTime.now();
    private Integer likes = 0;
    private Integer dislikes = 0;
    private Integer views = 0;
}
