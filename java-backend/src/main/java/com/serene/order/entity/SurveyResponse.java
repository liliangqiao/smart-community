package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 调查答复实体，存储用户提交给调查问卷的答复/内容
 */
@Entity
@Table(name = "survey_responses")
@Data
public class SurveyResponse {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long surveyId;
    private Long userId;
    private String userName;
    private String content; // 用户填写的表态内容
    private LocalDateTime respondedAt = LocalDateTime.now();
}