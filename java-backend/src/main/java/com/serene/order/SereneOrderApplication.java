package com.serene.order;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Serene Order Spring Boot 应用的主入口点
 * 该类引导整个应用上下文并启动嵌入式 Web 服务器
 * 该应用是一个物业管理和账单系统，处理用户管理、工单处理、技师排程和自动账单生成
 * 启用调度以支持后台任务，如由 BillScheduler 管理的自动月度账单创建和逾期账单检测
 */
@SpringBootApplication
@EnableScheduling
public class SereneOrderApplication {
    /**
     * Starts the Spring Boot application.
     *
     * @param args the startup arguments
     */
    public static void main(String[] args) {
        SpringApplication.run(SereneOrderApplication.class, args);
    }
}
