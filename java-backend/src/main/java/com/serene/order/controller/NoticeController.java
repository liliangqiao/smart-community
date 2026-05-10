package com.serene.order.controller;

import com.serene.order.entity.Notice;
import com.serene.order.entity.NoticeView;
import com.serene.order.entity.NoticeVote;
import com.serene.order.repository.NoticeRepository;
import com.serene.order.repository.NoticeViewRepository;
import com.serene.order.repository.NoticeVoteRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 社区公告管理控制器
 * 提供 /api/notices 端点，包含CRUD操作、浏览和投票（点赞/差评）功能
 * 处理公告发布、浏览计数和用户反馈追踪
 */
@RestController
@RequestMapping("/api/notices")
@CrossOrigin(origins = "*")
public class NoticeController {

    @Autowired
    private NoticeRepository noticeRepository;
    @Autowired
    private NoticeViewRepository noticeViewRepository;
    @Autowired
    private NoticeVoteRepository noticeVoteRepository;

    /**
     * Gets all notices.
     *
     * @param page the page index
     * @param size the page size
     * @return the response payload
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllNotices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "4") int size) {
        Page<Notice> noticesPage = noticeRepository.findAllByOrderByIsPinnedDescPublishDateDesc(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "publishDate")));
        // 更新每条公告的浏览次数、点赞数、差评数
        for (Notice notice : noticesPage.getContent()) {
            long viewCount = noticeViewRepository.countByNoticeId(notice.getId());
            notice.setViews((int) viewCount);
            notice.setLikes((int) noticeVoteRepository.countByNoticeIdAndVoteType(notice.getId(), "LIKE"));
            notice.setDislikes((int) noticeVoteRepository.countByNoticeIdAndVoteType(notice.getId(), "DISLIKE"));
        }
        Map<String, Object> result = new HashMap<>();
        result.put("content", noticesPage.getContent());
        result.put("totalElements", noticesPage.getTotalElements());
        result.put("totalPages", noticesPage.getTotalPages());
        result.put("currentPage", page);
        result.put("pageSize", size);
        return ResponseEntity.ok(result);
    }

    /**
     * Gets notice by ID.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}")
    public ResponseEntity<Notice> getNoticeById(@PathVariable Long id) {
        return noticeRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Creates notice.
     *
     * @param data the request data
     * @return the operation result
     */
    @PostMapping
    public Notice createNotice(@RequestBody Map<String, Object> data) {
        Notice notice = new Notice();
        notice.setTitle(data.get("title").toString());
        notice.setContent(data.get("content").toString());
        notice.setAuthor(data.get("author").toString());
        notice.setIsPinned(Boolean.TRUE.equals(data.get("isPinned")));
        notice.setPublishDate(LocalDateTime.now());
        notice.setViews(0);
        notice.setLikes(0);
        notice.setDislikes(0);
        return noticeRepository.save(notice);
    }

    /**
     * Updates notice.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PutMapping("/{id}")
    public ResponseEntity<Notice> updateNotice(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        return noticeRepository.findById(id)
                .map(notice -> {
                    if (data.containsKey("title")) {
                        notice.setTitle(data.get("title").toString());
                    }
                    if (data.containsKey("content")) {
                        notice.setContent(data.get("content").toString());
                    }
                    if (data.containsKey("author")) {
                        notice.setAuthor(data.get("author").toString());
                    }
                    if (data.containsKey("isPinned")) {
                        notice.setIsPinned(Boolean.TRUE.equals(data.get("isPinned")));
                    }
                    return ResponseEntity.ok(noticeRepository.save(notice));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Deletes notice.
     *
     * @param id the target ID
     * @return the response payload
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNotice(@PathVariable Long id) {
        if (noticeRepository.existsById(id)) {
            noticeRepository.deleteById(id);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "删除成功");
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Records notice.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PostMapping("/{id}/view")
    public ResponseEntity<Map<String, Object>> viewNotice(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        Long userId = Long.parseLong(data.get("userId").toString());

        // 检查是否已浏览过
        if (noticeViewRepository.findByNoticeIdAndUserId(id, userId).isPresent()) {
            // 已浏览过，返回当前统计
            Notice notice = noticeRepository.findById(id).orElse(null);
            long viewCount = noticeViewRepository.countByNoticeId(id);
            Map<String, Object> result = new HashMap<>();
            result.put("notice", notice);
            result.put("viewCount", viewCount);
            result.put("alreadyViewed", true);
            return ResponseEntity.ok(result);
        }

        // 记录浏览
        NoticeView view = new NoticeView();
        view.setNoticeId(id);
        view.setUserId(userId);
        noticeViewRepository.save(view);

        // 更新浏览总数到 Notice 表
        Notice notice = noticeRepository.findById(id).orElse(null);
        long viewCount = noticeViewRepository.countByNoticeId(id);
        if (notice != null) {
            notice.setViews((int) viewCount);
            noticeRepository.save(notice);
        }
        Map<String, Object> result = new HashMap<>();
        result.put("notice", notice);
        result.put("viewCount", viewCount);
        result.put("alreadyViewed", false);
        return ResponseEntity.ok(result);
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
        result.put("userVote", noticeVoteRepository.findByNoticeIdAndUserId(id, userId).map(NoticeVote::getVoteType).orElse(null));
        result.put("likes", noticeVoteRepository.countByNoticeIdAndVoteType(id, "LIKE"));
        result.put("dislikes", noticeVoteRepository.countByNoticeIdAndVoteType(id, "DISLIKE"));
        return ResponseEntity.ok(result);
    }

    /**
     * Submits notice.
     *
     * @param id the target ID
     * @param data the request data
     * @return the response payload
     */
    @PostMapping("/{id}/vote")
    public ResponseEntity<Map<String, Object>> voteNotice(@PathVariable Long id, @RequestBody Map<String, Object> data) {
        Long userId = Long.parseLong(data.get("userId").toString());
        String voteType = data.get("voteType").toString(); // "LIKE" or "DISLIKE"

        // 查找用户已有的投票
        var existingVote = noticeVoteRepository.findByNoticeIdAndUserId(id, userId);

        Map<String, Object> result = new HashMap<>();
        long likes = noticeVoteRepository.countByNoticeIdAndVoteType(id, "LIKE");
        long dislikes = noticeVoteRepository.countByNoticeIdAndVoteType(id, "DISLIKE");

        if (existingVote.isPresent()) {
            NoticeVote oldVote = existingVote.get();
            if (oldVote.getVoteType().equals(voteType)) {
                // 相同投票类型，取消投票
                noticeVoteRepository.delete(oldVote);
                likes = noticeVoteRepository.countByNoticeIdAndVoteType(id, "LIKE");
                dislikes = noticeVoteRepository.countByNoticeIdAndVoteType(id, "DISLIKE");
                result.put("userVote", null);
                result.put("action", "removed");
            } else {
                // 不同投票类型，更改投票
                oldVote.setVoteType(voteType);
                noticeVoteRepository.save(oldVote);
                result.put("userVote", voteType);
                result.put("action", "changed");
            }
        } else {
            // 新增投票
            NoticeVote vote = new NoticeVote();
            vote.setNoticeId(id);
            vote.setUserId(userId);
            vote.setVoteType(voteType);
            noticeVoteRepository.save(vote);
            result.put("userVote", voteType);
            result.put("action", "added");
        }

        result.put("likes", noticeVoteRepository.countByNoticeIdAndVoteType(id, "LIKE"));
        result.put("dislikes", noticeVoteRepository.countByNoticeIdAndVoteType(id, "DISLIKE"));

        // 同时更新 Notice 表的 likes 和 dislikes 字段
        noticeRepository.findById(id).ifPresent(notice -> {
            notice.setLikes((int) noticeVoteRepository.countByNoticeIdAndVoteType(id, "LIKE"));
            notice.setDislikes((int) noticeVoteRepository.countByNoticeIdAndVoteType(id, "DISLIKE"));
            noticeRepository.save(notice);
        });

        return ResponseEntity.ok(result);
    }
}