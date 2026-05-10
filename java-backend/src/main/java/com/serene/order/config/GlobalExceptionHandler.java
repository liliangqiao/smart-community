package com.serene.order.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

/**
 * 全局异常处理器
 * 用于捕获和处理应用程序中的各种异常
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Handles handle illegal argument exception.
     *
     * @param e the e
     * @return the response payload
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgumentException(IllegalArgumentException e) {
        Map<String, Object> response = new HashMap<>();
        response.put("status", HttpStatus.BAD_REQUEST.value());
        response.put("error", "Bad Request");
        response.put("message", "请求格式错误，请检查您的请求");
        
        return ResponseEntity.badRequest().body(response);
    }

    /**
     * Handles handle general exception.
     *
     * @param e the e
     * @return the response payload
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneralException(Exception e) {
        e.printStackTrace(); // 打印异常到日志
        Map<String, Object> response = new HashMap<>();
        response.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
        response.put("error", "Internal Server Error");
        response.put("message", "服务器内部错误: " + e.getMessage());
        response.put("cause", e.getCause() != null ? e.getCause().getMessage() : "unknown");

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }
}
