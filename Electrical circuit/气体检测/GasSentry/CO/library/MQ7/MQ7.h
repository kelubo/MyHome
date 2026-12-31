/*
 * MQ-7 一氧化碳传感器库
 * 碳哨 CarbonSentry (GS-CO-01) 使用
 * 版本: v1.0
 * 日期: 2026-12-31
 */

#ifndef MQ7_H
#define MQ7_H

#include <Arduino.h>

// 传感器特性（MQ-7 数据手册，标准条件 20°C、65% RH）
#define MQ7_RL 10.0            // 负载电阻(kΩ)，板上可调
#define MQ7_R0 10.0            // 清洁空气中 Rs/R0 = 1 的基准阻值(kΩ)
#define MQ7_VCC 5.0            // 工作电压(V)

// 浓度换算幂律参数：ppm = a * pow(Rs/R0, b)
// 依据数据手册近似对数-线性曲线估算，未经标准气体多点标定，
// 正式使用前须用已知浓度 CO 标准气校准（见 README 校准说明）。
#define MQ7_CURVE_A 110.0
#define MQ7_CURVE_B -1.9

class MQ7 {
private:
    uint8_t _pin;
    float _rl;
    float _r0;
    float _voltage;

public:
    MQ7(uint8_t pin);
    void begin();
    float getRawValue();
    float getResistance();
    float getCO(float temperature = 25.0);
    float getPPM(float a, float b);
    void calibrate(float cleanAirFactor = 1.0);
};

#endif /* MQ7_H */
