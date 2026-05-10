# 宁静之序 - Java Spring Boot 后端项目

本项目是为“宁静之序高端社区管理终端”提供的 Java 后端实现。

## 核心技术栈
- **Spring Boot 3.1.5**
- **Spring Data JPA** (数据库操作)
- **MySQL** (持久化存储)
- **Lombok** (代码简化)
- **Spring Security + JWT** (建议后续集成)

## 快速启动指南

### 1. 环境准备
- 安装 **JDK 17** 或更高版本。
- 安装 **MySQL 8.0** 数据库。
- 推荐使用 **IntelliJ IDEA** 作为开发工具。

### 2. 数据库配置
在 `src/main/resources/application.properties` 中修改您的数据库连接信息：
```properties
spring.datasource.username=您的用户名
spring.datasource.password=您的密码
```

### 3. 连接前端
您可以在 React 前端项目中使用 Axios 定义 API 基础地址：
```typescript
// 在前端代码中
const API_BASE_URL = 'http://localhost:3000/api';
```

### 4. 运行
在 IDE 中运行 `SereneOrderApplication.java` 的 `main` 方法即可启动服务器。
默认监听端口：**3000**。

---

## 目录结构说明
- `entity/`: 对应数据库表的 Java 类（如报修单、用户）。
- `repository/`: 用于执行 SQL 查询的接口。
- `controller/`: 定义 HTTP 接口（如 GET /api/repairs）。
