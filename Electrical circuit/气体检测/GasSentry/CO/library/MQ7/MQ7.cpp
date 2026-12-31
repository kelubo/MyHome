/*
 * MQ-7 一氧化碳传感器库
 * 版本: v1.0
 * 日期: 2026-12-31
 */

#include "MQ7.h"

MQ7::MQ7(uint8_t pin) {
    _pin = pin;
    _rl = MQ7_RL;
    _r0 = MQ7_R0;
    _voltage = 0;
}

/*
 * 初始化传感器
 */
void MQ7::begin() {
    pinMode(_pin, INPUT);
    calibrate(1.0);
}

/*
 * 获取原始ADC电压值
 */
float MQ7::getRawValue() {
    int adcValue = analogRead(_pin);
    _voltage = adcValue * (5.0 / 1023.0);
    return _voltage;
}

/*
 * 获取传感器电阻值 (kΩ)
 * Rs = (Vcc - Vout) * RL / Vout
 */
float MQ7::getResistance() {
    getRawValue();
    if (_voltage <= 0.0) return 1e6;
    float rs = (MQ7_VCC - _voltage) * _rl / _voltage;
    return rs;
}

/*
 * 获取CO浓度 (ppm)
 * 幂律换算 + 温度补偿（近似，正式使用需标准气标定）
 */
float MQ7::getCO(float temperature) {
    return getPPM(MQ7_CURVE_A, MQ7_CURVE_B);
}

/*
 * 使用幂函数计算ppm: ppm = a * (Rs/R0)^b
 */
float MQ7::getPPM(float a, float b) {
    float rs = getResistance();
    float ratio = rs / _r0;

    float ppm = 0.0;
    if (ratio > 0.05 && ratio < 20.0) {
        ppm = a * pow(ratio, b);
    }
    if (ppm < 0) ppm = 0;
    return ppm;
}

/*
 * 校准传感器
 * 在清洁空气中连续采样取平均，将当前阻值设为基准
 * cleanAirFactor: 清洁空气校正系数（默认 1.0）
 */
void MQ7::calibrate(float cleanAirFactor) {
    float sum = 0;
    const int samples = 100;

    for (int i = 0; i < samples; i++) {
        sum += getResistance();
        delay(10);
    }

    float avgRs = sum / samples;
    _r0 = avgRs / cleanAirFactor;
}
