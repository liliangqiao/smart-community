package com.serene.order.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

/**
 * 应用中用于 JSON Web Token (JWT) 操作的工具组件
 * 使用 JJWT 库提供令牌生成、验证和声明提取功能
 * 这是一个 Spring 组件，从应用配置中读取 JWT 密钥和过期设置，
 * 被安全层用于通过从令牌中提取用户身份和角色信息来认证和授权请求
 */
@Component
public class JwtUtil {

    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration}")
    private Long expiration;

    /**
     * Gets signing key.
     * @return the signing key
     */
    private SecretKey getSigningKey() {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Generates token.
     *
     * @param username the username
     * @param role the role
     * @return the resulting string value
     */
    public String generateToken(String username, String role) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", role);
        return createToken(claims, username);
    }

    /**
     * Creates token.
     *
     * @param claims the token claims
     * @param subject the token subject
     * @return the resulting string value
     */
    private String createToken(Map<String, Object> claims, String subject) {
        Date now = new Date();
        Date expirationDate = new Date(now.getTime() + expiration);

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(subject)
                .setIssuedAt(now)
                .setExpiration(expirationDate)
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    /**
     * Validates token.
     *
     * @param token the JWT token
     * @return whether the check passes
     */
    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Extracts username.
     *
     * @param token the JWT token
     * @return the resulting string value
     */
    public String extractUsername(String token) {
        return getClaims(token).getSubject();
    }

    /**
     * Extracts role.
     *
     * @param token the JWT token
     * @return the resulting string value
     */
    public String extractRole(String token) {
        return (String) getClaims(token).get("role");
    }

    /**
     * Gets claims.
     *
     * @param token the JWT token
     * @return the parsed token claims
     */
    private Claims getClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}