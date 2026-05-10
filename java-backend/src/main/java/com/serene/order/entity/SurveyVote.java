package com.serene.order.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 调查投票实体，追踪用户对调查问卷的参与/投票
 */
@Entity
@Table(name = "survey_votes")
@Data
public class SurveyVote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long surveyId;
    private Long userId;
    private String userName;
    private LocalDateTime votedAt = LocalDateTime.now();
}