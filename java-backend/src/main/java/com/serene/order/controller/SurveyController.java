package com.serene.order.controller;

import com.serene.order.entity.Survey;
import com.serene.order.entity.SurveyVote;
import com.serene.order.entity.SurveyResponse;
import com.serene.order.repository.SurveyRepository;
import com.serene.order.repository.SurveyVoteRepository;
import com.serene.order.repository.SurveyResponseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 社区调查问卷管理控制器
 * 提供 /api/surveys 端点，包含CRUD操作、参与追踪和答复收集功能
 * 处理调查生命周期、投票状态和参与者的答复管理
 */
@RestController
@RequestMapping("/api/surveys")
@CrossOrigin(origins = "*")
public class SurveyController {

    @Autowired
    private SurveyRepository surveyRepository;
    @Autowired
    private SurveyVoteRepository surveyVoteRepository;
    @Autowired
    private SurveyResponseRepository surveyResponseRepository;

    /**
     * Gets all surveys.
     *
     * @param page the page index
     * @param size the page size
     * @param status the status
     * @return the response payload
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllSurveys(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "3") int size,
            @RequestParam(required = false) String status) {
        // 自动将已截止的调查状态更新为"已结束"
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime todayEnd = LocalDateTime.of(LocalDate.now(), LocalTime.MAX);
        List<Survey> allSurveys = surveyRepository.findAll();
        for (Survey survey : allSurveys) {
            if ("进行中".equals(survey.getStatus()) && survey.getDeadline() != null && survey.getDeadline().isBefore(todayEnd)) {
                survey.setStatus("已结束");
                surveyRepository.save(survey);
            }
        }

        Page<Survey> surveysPage;
        if (status != null && !status.isEmpty()) {
            surveysPage = surveyRepository.findByStatus(status, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        } else {
            surveysPage = surveyRepository.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        }
        Map<String, Object> result = new HashMap<>();
        result.put("content", surveysPage.getContent());
        result.put("totalElements", surveysPage.getTotalElements());
        result.put("totalPages", surveysPage.getTotalPages());
        result.put("currentPage", page);
        result.put("pageSize", size);
        return ResponseEntity.ok(result);
    }

    /**
     * Gets survey by ID.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}")
    public ResponseEntity<Survey> getSurveyById(@PathVariable Long id) {
        return surveyRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Creates survey.
     *
     * @param data the request data
     * @return the operation result
     */
    @PostMapping
    public Survey createSurvey(@RequestBody Map<String, Object> data) {
        Survey survey = new Survey();
        survey.setTitle(data.get("title").toString());
        survey.setDescription(data.get("description").toString());
        survey.setAuthor(data.get("author").toString());
        if (data.containsKey("targetParticipants")) {
            survey.setTargetParticipants(Integer.parseInt(data.get("targetParticipants").toString()));
        }
        if (data.containsKey("deadline")) {
            String deadlineStr = data.get("deadline").toString();
            try {
                survey.setDeadline(LocalDateTime.parse(deadlineStr));
            } catch (Exception e) {
                LocalDate localDate = LocalDate.parse(deadlineStr, DateTimeFormatter.ISO_LOCAL_DATE);
                survey.setDeadline(localDate.atStartOfDay());
            }
        }
        survey.setParticipants(0);
        survey.setStatus("进行中");
        if (data.containsKey("priority")) {
            survey.setPriority(data.get("priority").toString());
        }
        return surveyRepository.save(survey);
    }

    /**
     * Updates survey.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PutMapping("/{id}")
    public ResponseEntity<Survey> updateSurvey(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        return surveyRepository.findById(id)
                .map(survey -> {
                    if (data.containsKey("title")) {
                        survey.setTitle(data.get("title").toString());
                    }
                    if (data.containsKey("description")) {
                        survey.setDescription(data.get("description").toString());
                    }
                    if (data.containsKey("participants")) {
                        survey.setParticipants(Integer.parseInt(data.get("participants").toString()));
                    }
                    if (data.containsKey("targetParticipants")) {
                        survey.setTargetParticipants(Integer.parseInt(data.get("targetParticipants").toString()));
                    }
                    if (data.containsKey("status")) {
                        survey.setStatus(data.get("status").toString());
                    }
                    if (data.containsKey("priority")) {
                        survey.setPriority(data.get("priority").toString());
                    }
                    if (data.containsKey("deadline") && data.get("deadline") != null) {
                        String deadlineStr = data.get("deadline").toString();
                        if (deadlineStr != null && !deadlineStr.isEmpty()) {
                            try {
                                survey.setDeadline(LocalDateTime.parse(deadlineStr));
                            } catch (Exception e) {
                                LocalDate localDate = LocalDate.parse(deadlineStr, DateTimeFormatter.ISO_LOCAL_DATE);
                                survey.setDeadline(localDate.atStartOfDay());
                            }
                        }
                    }
                    return ResponseEntity.ok(surveyRepository.save(survey));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Deletes survey.
     *
     * @param id the target ID
     * @return the response payload
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSurvey(@PathVariable Long id) {
        if (surveyRepository.existsById(id)) {
            surveyRepository.deleteById(id);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "删除成功");
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Gets vote status.
     *
     * @param id the target ID
     * @param userId the user ID
     * @return the response payload
     */
    @GetMapping("/{id}/vote-status")
    public ResponseEntity<Map<String, Object>> getVoteStatus(@PathVariable Long id, @RequestParam Long userId) {
        Map<String, Object> result = new HashMap<>();
        boolean hasVoted = surveyVoteRepository.findBySurveyIdAndUserId(id, userId).isPresent();
        long participantCount = surveyVoteRepository.countBySurveyId(id);
        result.put("hasVoted", hasVoted);
        result.put("participants", participantCount);
        return ResponseEntity.ok(result);
    }

    /**
     * Submits survey.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PostMapping("/{id}/vote")
    public ResponseEntity<Map<String, Object>> voteSurvey(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        Long userId = Long.parseLong(data.get("userId").toString());
        String userName = data.get("userName").toString();
        String content = data.containsKey("content") ? data.get("content").toString() : "";

        Map<String, Object> result = new HashMap<>();

        // 检查是否已投票
        if (surveyVoteRepository.findBySurveyIdAndUserId(id, userId).isPresent()) {
            result.put("message", "您已经参与过此调查");
            result.put("hasVoted", true);
            result.put("participants", surveyVoteRepository.countBySurveyId(id));
            return ResponseEntity.ok(result);
        }

        // 记录投票
        SurveyVote vote = new SurveyVote();
        vote.setSurveyId(id);
        vote.setUserId(userId);
        vote.setUserName(userName);
        surveyVoteRepository.save(vote);

        // 记录用户表态内容
        if (content != null && !content.isEmpty()) {
            SurveyResponse response = new SurveyResponse();
            response.setSurveyId(id);
            response.setUserId(userId);
            response.setUserName(userName);
            response.setContent(content);
            surveyResponseRepository.save(response);
        }

        // 更新调查参与人数
        Survey survey = surveyRepository.findById(id).orElse(null);
        if (survey != null) {
            long participantCount = surveyVoteRepository.countBySurveyId(id);
            survey.setParticipants((int) participantCount);
            surveyRepository.save(survey);
            result.put("participants", participantCount);
        }

        result.put("message", "参与成功");
        result.put("hasVoted", true);
        return ResponseEntity.ok(result);
    }

    /**
     * Gets survey responses.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}/responses")
    public ResponseEntity<Map<String, Object>> getSurveyResponses(@PathVariable Long id) {
        Survey survey = surveyRepository.findById(id).orElse(null);
        if (survey == null) {
            return ResponseEntity.notFound().build();
        }

        List<SurveyResponse> responses = surveyResponseRepository.findBySurveyIdOrderByRespondedAtDesc(id);
        long participantCount = surveyVoteRepository.countBySurveyId(id);

        Map<String, Object> result = new HashMap<>();
        result.put("survey", survey);
        result.put("participants", participantCount);
        result.put("responses", responses);
        return ResponseEntity.ok(result);
    }

    /**
     * Seeds test data.
     * @return the response payload
     */
    @PostMapping("/seed")
    public ResponseEntity<List<Survey>> seedTestData() {
        // 紧急问卷 - 进行中
        Survey urgent1 = new Survey();
        urgent1.setTitle("关于小区电梯更新的紧急征询");
        urgent1.setDescription("由于3号楼电梯使用超过15年，存在安全隐患，计划申请维修基金进行更换。需要超过2/3业主同意方可启动。请各位业主百忙之中抽空投票，感谢配合！");
        urgent1.setAuthor("物业管理处");
        urgent1.setTargetParticipants(200);
        urgent1.setParticipants(156);
        urgent1.setDeadline(LocalDateTime.now().plusDays(3));
        urgent1.setStatus("进行中");
        urgent1.setPriority("URGENT");
        surveyRepository.save(urgent1);

        Survey urgent2 = new Survey();
        urgent2.setTitle("消防系统改造方案投票");
        urgent2.setDescription("区消防局检查要求更新小区消防系统，现有三个方案：A方案更换全部烟感探测器；B方案在A基础上增加手动报警按钮；C方案包含喷淋系统改造。请选择您认可的方案。");
        urgent2.setAuthor("安全管理委员会");
        urgent2.setTargetParticipants(300);
        urgent2.setParticipants(89);
        urgent2.setDeadline(LocalDateTime.now().plusDays(7));
        urgent2.setStatus("进行中");
        urgent2.setPriority("URGENT");
        surveyRepository.save(urgent2);

        // 普通问卷 - 进行中
        Survey normal1 = new Survey();
        normal1.setTitle("夏季户外音乐会安排意见征集");
        normal1.setDescription("计划在7月中旬举办小区户外音乐会，现征集节目类型偏好：1. 流行音乐专场 2. 经典老歌联唱 3. 儿童才艺表演 4. 多元化综合场");
        normal1.setAuthor("文化活动组");
        normal1.setTargetParticipants(150);
        normal1.setParticipants(67);
        normal1.setDeadline(LocalDateTime.now().plusDays(14));
        normal1.setStatus("进行中");
        normal1.setPriority("NORMAL");
        surveyRepository.save(normal1);

        Survey normal2 = new Survey();
        normal2.setTitle("垃圾分类方案优化建议");
        normal2.setDescription("为响应政府垃圾分类号召，优化现有分类方案。现新增3个试点楼层，征求业主对垃圾投放时间、分类标准等方面的建议。");
        normal2.setAuthor("环保工作组");
        normal2.setTargetParticipants(100);
        normal2.setParticipants(42);
        normal2.setDeadline(LocalDateTime.now().plusDays(21));
        normal2.setStatus("进行中");
        normal2.setPriority("NORMAL");
        surveyRepository.save(normal2);

        Survey normal3 = new Survey();
        normal3.setTitle("小区健身器材更新换代意见");
        normal3.setDescription("现有健身器材老化严重，计划采购一批新设备。请选择您期望的器材类型：1. 跑步机/椭圆机 2. 力量训练器械 3. 动感单车 4. 太极/瑜伽器材");
        normal3.setAuthor("社区服务部");
        normal3.setTargetParticipants(80);
        normal3.setParticipants(35);
        normal3.setDeadline(LocalDateTime.now().plusDays(30));
        normal3.setStatus("进行中");
        normal3.setPriority("NORMAL");
        surveyRepository.save(normal3);

        // 已结束的问卷 - 历史记录
        Survey completed1 = new Survey();
        completed1.setTitle("2026年春节期间车辆管理方案");
        completed1.setDescription("春节期间为缓解停车压力，临时实行单双号限行措施。");
        completed1.setAuthor("停车管理委员会");
        completed1.setTargetParticipants(200);
        completed1.setParticipants(198);
        completed1.setDeadline(LocalDateTime.now().minusDays(30));
        completed1.setStatus("已结束");
        completed1.setPriority("NORMAL");
        surveyRepository.save(completed1);

        Survey completed2 = new Survey();
        completed2.setTitle("业主委员会换届选举");
        completed2.setDescription("本届业主委员会任期已满，现进行换届选举，提名候选人有：张华、李明、王芳。");
        completed2.setAuthor("业委会筹备组");
        completed2.setTargetParticipants(250);
        completed2.setParticipants(245);
        completed2.setDeadline(LocalDateTime.now().minusDays(15));
        completed2.setStatus("已结束");
        completed2.setPriority("URGENT");
        surveyRepository.save(completed2);

        Survey completed3 = new Survey();
        completed3.setTitle("公共收益分配方案表决");
        completed3.setDescription("2025年度公共收益（电梯广告、停车费分成等）共计52万元，计划按比例返还给各位业主。");
        completed3.setAuthor("财务管理组");
        completed3.setTargetParticipants(300);
        completed3.setParticipants(289);
        completed3.setDeadline(LocalDateTime.now().minusDays(45));
        completed3.setStatus("已结束");
        completed3.setPriority("NORMAL");
        surveyRepository.save(completed3);

        return ResponseEntity.ok(surveyRepository.findAll());
    }
}