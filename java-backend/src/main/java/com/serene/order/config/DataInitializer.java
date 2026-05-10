package com.serene.order.config;

import com.serene.order.entity.Technician;
import com.serene.order.repository.TechnicianRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 应用启动初始化器，用于设置默认技师数据
 * 实现 CommandLineRunner 以在 Spring Boot 应用启动序列期间执行
 * 确保所有现有技师都有密码凭证（默认："123456"），并在技师仓库为空时
 * 向系统填充示例技师数据
 * 该类为应用的维护操作提供数据初始化功能
 */
@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    /**
     * Runs initialization logic after application startup.
     *
     * @param args the startup arguments
     */
    @Override
    public void run(String... args) {
        // 确保所有技师有密码
        technicianRepository.findAll().forEach(tech -> {
            if (tech.getPassword() == null || tech.getPassword().isEmpty()) {
                tech.setPassword(passwordEncoder.encode("123456"));
                technicianRepository.save(tech);
            }
        });

        if (technicianRepository.count() == 0) {
            // 李师傅，水电维修/管道维修，0工单，available，138-001-001
            Technician li = new Technician();
            li.setName("李师傅");
            li.setSkills("水电维修,管道维修");
            li.setWorkload(0);
            li.setStatus("available");
            li.setPhone("138-001-001");
            li.setPassword(passwordEncoder.encode("123456"));
            technicianRepository.save(li);

            // 王师傅，家电维修/电路维修，1工单，busy，138-001-002
            Technician wang = new Technician();
            wang.setName("王师傅");
            wang.setSkills("家电维修,电路维修");
            wang.setWorkload(1);
            wang.setStatus("busy");
            wang.setPhone("138-001-002");
            wang.setPassword(passwordEncoder.encode("123456"));
            technicianRepository.save(wang);

            // 张师傅，门窗维修/锁具维修，0工单，available，138-001-003
            Technician zhang = new Technician();
            zhang.setName("张师傅");
            zhang.setSkills("门窗维修,锁具维修");
            zhang.setWorkload(0);
            zhang.setStatus("available");
            zhang.setPhone("138-001-003");
            zhang.setPassword(passwordEncoder.encode("123456"));
            technicianRepository.save(zhang);

            // 陈师傅，公共设施/园林绿化，0工单，offline，138-001-004
            Technician chen = new Technician();
            chen.setName("陈师傅");
            chen.setSkills("公共设施,园林绿化");
            chen.setWorkload(0);
            chen.setStatus("offline");
            chen.setPhone("138-001-004");
            chen.setPassword(passwordEncoder.encode("123456"));
            technicianRepository.save(chen);

            // 刘师傅，水电维修/家电维修，0工单，available，138-001-005
            Technician liu = new Technician();
            liu.setName("刘师傅");
            liu.setSkills("水电维修,家电维修");
            liu.setWorkload(0);
            liu.setStatus("available");
            liu.setPhone("138-001-005");
            liu.setPassword(passwordEncoder.encode("123456"));
            technicianRepository.save(liu);
        }
    }
}