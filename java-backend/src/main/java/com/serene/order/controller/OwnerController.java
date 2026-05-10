package com.serene.order.controller;

import com.serene.order.entity.User;
import com.serene.order.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 业主管理控制器（角色为USER的用户）
 * 提供 /api/owners 端点，包含CRUD操作、搜索和活跃业主筛选功能
 * 处理业主资料管理和房产信息更新
 */
@RestController
@RequestMapping("/api/owners")
@CrossOrigin(origins = "*")
public class OwnerController {

    @Autowired
    private UserRepository userRepository;

    /**
     * Gets all owners.
     *
     * @param search the search keyword
     * @return the response payload
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllOwners(
            @RequestParam(required = false) String search) {
        List<User> allUsers = userRepository.findAll();
        // 过滤出业主角色
        List<User> owners = allUsers.stream()
            .filter(user -> "USER".equals(user.getRole()))
            .collect(Collectors.toList());
        
        // 如果有关键词，进行搜索过滤
        if (search != null && !search.isEmpty()) {
            final String keyword = search.toLowerCase();
            owners = owners.stream()
                .filter(o -> 
                    (o.getFullName() != null && o.getFullName().toLowerCase().contains(keyword)) ||
                    (o.getPhone() != null && o.getPhone().contains(keyword)) ||
                    (o.getBuilding() != null && o.getBuilding().toLowerCase().contains(keyword)) ||
                    (o.getRoomNumber() != null && o.getRoomNumber().contains(keyword))
                )
                .collect(Collectors.toList());
        }
        
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", owners);
        return ResponseEntity.ok(response);
    }

    /**
     * Gets owner by ID.
     *
     * @param id the target ID
     * @return the response payload
     */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getOwnerById(@PathVariable Long id) {
        User owner = userRepository.findById(id).orElse(null);
        Map<String, Object> response = new HashMap<>();
        if (owner != null && "USER".equals(owner.getRole())) {
            response.put("success", true);
            response.put("data", owner);
            return ResponseEntity.ok(response);
        } else {
            response.put("success", false);
            response.put("message", "业主不存在");
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Creates owner.
     *
     * @param owner the owner
     * @return the response payload
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> createOwner(@RequestBody User owner) {
        Map<String, Object> response = new HashMap<>();
        try {
            // 检查手机号是否已存在
            User existingUser = userRepository.findByPhone(owner.getPhone()).orElse(null);
            if (existingUser != null) {
                response.put("success", false);
                response.put("message", "该手机号已存在");
                return ResponseEntity.badRequest().body(response);
            }
            
            // 设置业主角色和默认值
            owner.setRole("USER");
            owner.setUsername(owner.getPhone()); // 用户名默认为手机号
            if (owner.getPassword() == null || owner.getPassword().isEmpty()) {
                owner.setPassword("123456"); // 默认密码
            }
            
            User savedOwner = userRepository.save(owner);
            response.put("success", true);
            response.put("data", savedOwner);
            response.put("message", "业主添加成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", "添加失败：" + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Updates owner.
     *
     * @param id the target ID
     * @param ownerData the owner data
     * @return the response payload
     */
    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateOwner(@PathVariable Long id, @RequestBody User ownerData) {
        User existingOwner = userRepository.findById(id).orElse(null);
        Map<String, Object> response = new HashMap<>();
        
        if (existingOwner == null || !"USER".equals(existingOwner.getRole())) {
            response.put("success", false);
            response.put("message", "业主不存在");
            return ResponseEntity.notFound().build();
        }

        try {
            // 更新字段
            if (ownerData.getFullName() != null) existingOwner.setFullName(ownerData.getFullName());
            if (ownerData.getBuilding() != null) existingOwner.setBuilding(ownerData.getBuilding());
            if (ownerData.getUnit() != null) existingOwner.setUnit(ownerData.getUnit());
            if (ownerData.getRoomNumber() != null) existingOwner.setRoomNumber(ownerData.getRoomNumber());
            if (ownerData.getArea() != null) existingOwner.setArea(ownerData.getArea());
            if (ownerData.getRate() != null) existingOwner.setRate(ownerData.getRate());
            if (ownerData.getStatus() != null) existingOwner.setStatus(ownerData.getStatus());
            
            // 如果手机号变更，需要检查是否重复
            if (ownerData.getPhone() != null && !existingOwner.getPhone().equals(ownerData.getPhone())) {
                User phoneExists = userRepository.findByPhone(ownerData.getPhone()).orElse(null);
                if (phoneExists != null && !phoneExists.getId().equals(id)) {
                    response.put("success", false);
                    response.put("message", "该手机号已被其他业主使用");
                    return ResponseEntity.badRequest().body(response);
                }
                existingOwner.setPhone(ownerData.getPhone());
                existingOwner.setUsername(ownerData.getPhone()); // 用户名也更新
            }
            
            User updatedOwner = userRepository.save(existingOwner);
            response.put("success", true);
            response.put("data", updatedOwner);
            response.put("message", "业主信息更新成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", "更新失败：" + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Deletes owner.
     *
     * @param id the target ID
     * @return the response payload
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteOwner(@PathVariable Long id) {
        User owner = userRepository.findById(id).orElse(null);
        Map<String, Object> response = new HashMap<>();
        
        if (owner == null || !"USER".equals(owner.getRole())) {
            response.put("success", false);
            response.put("message", "业主不存在");
            return ResponseEntity.notFound().build();
        }

        try {
            userRepository.deleteById(id);
            response.put("success", true);
            response.put("message", "业主删除成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("success", false);
            response.put("message", "删除失败：" + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Gets active owners.
     * @return the response payload
     */
    @GetMapping("/active")
    public ResponseEntity<Map<String, Object>> getActiveOwners() {
        List<User> allUsers = userRepository.findAll();
        List<User> activeOwners = allUsers.stream()
            .filter(user -> "USER".equals(user.getRole()) && "正常".equals(user.getStatus()))
            .collect(Collectors.toList());
        
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", activeOwners);
        return ResponseEntity.ok(response);
    }
}
