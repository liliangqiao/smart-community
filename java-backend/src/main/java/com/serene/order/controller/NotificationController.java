package com.serene.order.controller;

import com.serene.order.entity.Bill;
import com.serene.order.entity.Notification;
import com.serene.order.repository.BillRepository;
import com.serene.order.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 用户通知和账单提醒管理控制器
 * 提供 /api/notifications 端点，包含获取通知、未读计数和已读状态更新功能
 * 处理向业主推送账单通知
 */
@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private BillRepository billRepository;

    /**
     * Gets notifications.
     *
     * @param phone the phone number
     * @return the matching records
     */
    @GetMapping
    public List<Notification> getNotifications(@RequestParam String phone) {
        return notificationRepository.findByUserPhoneOrderByCreatedAtDesc(phone);
    }

    /**
     * Gets unread count.
     *
     * @param phone the phone number
     * @return the assembled result data
     */
    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(@RequestParam String phone) {
        long count = notificationRepository.findByUserPhoneAndIsReadFalseOrderByCreatedAtDesc(phone).size();
        Map<String, Long> result = new HashMap<>();
        result.put("count", count);
        return result;
    }

    /**
     * Marks as read.
     *
     * @param id the target ID
     * @return the response payload
     */
    @PutMapping("/{id}/read")
    public ResponseEntity<Notification> markAsRead(@PathVariable Long id) {
        return notificationRepository.findById(id)
                .map(notification -> {
                    notification.setIsRead(true);
                    return ResponseEntity.ok(notificationRepository.save(notification));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
 * 推送待缴费账单通知给业主，为每个待支付账单创建一条账单提醒通知
     * @param billIds 可选，指定要推送的账单ID列表，不传则推送所有待缴费和逾期账单
     * @return 包含推送结果消息、推送数量和待推送账单总数
     */
    @PostMapping("/push-bills")
    public ResponseEntity<Map<String, Object>> pushBillNotifications(@RequestBody(required = false) Map<String, List<Long>> body) {
        List<Bill> billsToPush;

        if (body != null && body.containsKey("billIds")) {
            // 选定账单推送
            List<Long> billIds = body.get("billIds");
            billsToPush = billRepository.findAllById(billIds).stream()
                .filter(b -> "PENDING".equals(b.getStatus()) || "OVERDUE".equals(b.getStatus()))
                .toList();
        } else {
            // 一键推送所有待缴费和逾期账单
            billsToPush = billRepository.findAll().stream()
                .filter(b -> "PENDING".equals(b.getStatus()) || "OVERDUE".equals(b.getStatus()))
                .toList();
        }

        int pushedCount = 0;

        for (Bill bill : billsToPush) {
            // 检查是否已经推送过该账单的通知
            boolean alreadyPushed = notificationRepository.findByUserPhoneOrderByCreatedAtDesc(bill.getOwnerPhone())
                .stream()
                .anyMatch(n -> "BILL".equals(n.getType()) && n.getContent() != null && n.getContent().contains(bill.getBillId()));

            if (!alreadyPushed) {
                Notification notification = new Notification();
                notification.setUserPhone(bill.getOwnerPhone());
                notification.setTitle("物业账单提醒");
                String statusText = "OVERDUE".equals(bill.getStatus()) ? "逾期" : "待支付";
                notification.setContent(String.format("您有一笔%s物业账单%s，金额¥%.2f，请及时缴费。", bill.getBillingPeriod(), statusText, bill.getTotalAmount()));
                notification.setType("BILL");
                notification.setIsRead(false);
                notification.setCreatedAt(LocalDateTime.now());
                notificationRepository.save(notification);
                pushedCount++;
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("message", "账单推送成功");
        result.put("pushedCount", pushedCount);
        result.put("totalPending", billsToPush.size());
        return ResponseEntity.ok(result);
    }
}
