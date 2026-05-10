package com.serene.order.controller;

import com.serene.order.entity.User;
import com.serene.order.entity.Technician;
import com.serene.order.repository.UserRepository;
import com.serene.order.repository.TechnicianRepository;
import com.serene.order.util.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 用户认证和注册控制器
 * 提供 /api/auth/login 和 /api/auth/register 端点
 * 支持普通用户和技师两种登录方式，使用JWT令牌生成
 */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    /**
     * Handles login.
     *
     * @param credentials the login credentials
     * @return the response payload
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String username = credentials.get("username");
        String password = credentials.get("password");

        // 先尝试技师登录（手机号登录，支持多种格式）
        String phoneForLookup = username != null ? username.replaceAll("[^0-9]", "") : null;
        // 支持 11位手机号 或 9位短号格式（如 138001001）
        if (phoneForLookup != null && phoneForLookup.length() >= 9) {
            var techOpt = technicianRepository.findByPhoneDigits(phoneForLookup);
            if (techOpt.isPresent()) {
                Technician tech = techOpt.get();
                if (passwordEncoder.matches(password, tech.getPassword())) {
                    String token = jwtUtil.generateToken(tech.getName(), "TECHNICIAN");
                    Map<String, Object> response = new HashMap<>();
                    response.put("token", token);
                    response.put("user", Map.of(
                        "id", tech.getId(),
                        "username", tech.getName(),
                        "fullName", tech.getName(),
                        "role", "TECHNICIAN",
                        "phone", tech.getPhone() != null ? tech.getPhone() : "",
                        "avatarUrl", tech.getAvatarUrl() != null ? tech.getAvatarUrl() : "",
                        "technicianId", tech.getId()
                    ));
                    return ResponseEntity.ok(response);
                }
            }
        }

        // 再尝试管理员/用户登录
        return userRepository.findByUsername(username)
                .filter(user -> passwordEncoder.matches(password, user.getPassword()))
                .map(user -> {
                    String token = jwtUtil.generateToken(user.getUsername(), user.getRole());
                    Map<String, Object> response = new HashMap<>();
                    response.put("token", token);
                    response.put("user", Map.of(
                        "id", user.getId() != null ? user.getId() : "",
                        "username", user.getUsername() != null ? user.getUsername() : "",
                        "fullName", user.getFullName() != null ? user.getFullName() : "",
                        "role", user.getRole() != null ? user.getRole() : "",
                        "phone", user.getPhone() != null ? user.getPhone() : "",
                        "avatarUrl", user.getAvatarUrl() != null ? user.getAvatarUrl() : ""
                    ));
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.status(401).body(Map.of("message", "账号或密码不匹配")));
    }

    /**
     * Handles register.
     *
     * @param user the user
     * @return the response payload
     */
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User user) {
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.status(400).body(Map.of("message", "用户名已存在"));
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        if (user.getRole() == null || user.getRole().isEmpty()) {
            user.setRole("USER");
        }

        User savedUser = userRepository.save(user);
        savedUser.setPassword(null);

        return ResponseEntity.ok(Map.of(
            "message", "注册成功",
            "user", savedUser
        ));
    }
}