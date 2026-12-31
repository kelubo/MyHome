/*
 * 碳哨（CarbonSentry）· 一氧化碳监测装置 - Arduino 版
 * 型号: GS-CO-01 | 系列: 气哨 GasSentry
 * 版本: v1.1
 * 日期: 2026-12-31
 *
 * 报警阈值依据 GBZ 2.1-2019（CO 非高原 PC-TWA 20 mg/m3 ≈ 17.4 ppm，
 * PC-STEL 30 mg/m3 ≈ 26 ppm），低报 17 ppm、高报 26 ppm。
 * MQ-7 为半导体传感器，仅作辅助预警，不可作为合规检测唯一依据。
 *
 * 注意：MQ-7 采用 60s 高电位(5V)/30s 低电位(1.4V) 交替加热周期，
 * 本固件用高电位周期采样；正式使用前需完成传感器老化（≥24h）
 * 与标准气校准。
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "MQ7.h"

// 引脚定义
#define CO_SENSOR_PIN A0       // MQ-7传感器模拟引脚
#define BUZZER_PIN 8           // 蜂鸣器引脚
#define LED_GREEN 4            // 绿色LED
#define LED_YELLOW 5           // 黄色LED
#define LED_RED 6              // 红色LED
#define BUTTON_PIN 7           // 按键引脚

// 报警阈值 (ppm)，依据见文件头；静音只屏蔽低报蜂鸣器
#define THRESHOLD_WARNING 17.0   // 低报：20 mg/m3 (PC-TWA)
#define THRESHOLD_DANGER 26.0    // 高报：30 mg/m3 (PC-STEL)

// 显示配置
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// 传感器对象
MQ7 coSensor(CO_SENSOR_PIN);

// 全局变量
float coConcentration = 0.0;     // CO浓度 (ppm)
float temperature = 25.0;        // 温度补偿
unsigned long lastUpdate = 0;    // 上次串口输出时间
bool alarmMuted = false;         // 低报蜂鸣器静音标志

/*
 * 初始化函数
 */
void setup() {
    Serial.begin(9600);

    // 初始化引脚
    pinMode(BUZZER_PIN, OUTPUT);
    pinMode(LED_GREEN, OUTPUT);
    pinMode(LED_YELLOW, OUTPUT);
    pinMode(LED_RED, OUTPUT);
    pinMode(BUTTON_PIN, INPUT_PULLUP);

    // 关闭所有LED和蜂鸣器
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(LED_GREEN, LOW);
    digitalWrite(LED_YELLOW, LOW);
    digitalWrite(LED_RED, LOW);

    // 初始化OLED显示屏
    Wire.begin();
    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
        Serial.println("OLED初始化失败");
        while (1);
    }

    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);
    display.setTextSize(2);
    display.println("CarbonSentry");
    display.setTextSize(1);
    display.println("GS-CO-01 Init...");
    display.display();

    delay(2000);

    Serial.println("碳哨 CarbonSentry (GS-CO-01) 初始化完成");
}

/*
 * 主循环
 */
void loop() {
    // 读取CO浓度
    coConcentration = coSensor.getCO(temperature);

    // 检查报警状态
    checkAlarm();

    // 更新显示
    updateDisplay();

    // 检查按钮（静音功能）
    if (digitalRead(BUTTON_PIN) == LOW) {
        alarmMuted = !alarmMuted;
        delay(200);
    }

    // 串口输出
    if (millis() - lastUpdate > 1000) {
        Serial.print("CO: ");
        Serial.print(coConcentration);
        Serial.println(" ppm");
        lastUpdate = millis();
    }

    delay(100);
}

/*
 * 检查报警状态
 * LED 始终反映真实浓度；静音仅屏蔽低报蜂鸣器，高报不可静音。
 */
void checkAlarm() {
    if (coConcentration >= THRESHOLD_DANGER) {
        // 高报 - 红色LED + 持续蜂鸣（强制）
        digitalWrite(LED_GREEN, LOW);
        digitalWrite(LED_YELLOW, LOW);
        digitalWrite(LED_RED, HIGH);
        digitalWrite(BUZZER_PIN, HIGH);
    }
    else if (coConcentration >= THRESHOLD_WARNING) {
        // 低报 - 黄色LED + 间歇蜂鸣（可静音）
        digitalWrite(LED_GREEN, LOW);
        digitalWrite(LED_YELLOW, HIGH);
        digitalWrite(LED_RED, LOW);

        if (alarmMuted) {
            digitalWrite(BUZZER_PIN, LOW);
        } else {
            static unsigned long lastBeep = 0;
            if (millis() - lastBeep > 500) {
                digitalWrite(BUZZER_PIN, !digitalRead(BUZZER_PIN));
                lastBeep = millis();
            }
        }
    }
    else {
        // 正常 - 绿色LED
        digitalWrite(LED_GREEN, HIGH);
        digitalWrite(LED_YELLOW, LOW);
        digitalWrite(LED_RED, LOW);
        digitalWrite(BUZZER_PIN, LOW);
    }
}

/*
 * 更新OLED显示
 */
void updateDisplay() {
    display.clearDisplay();
    display.setTextColor(SSD1306_WHITE);

    // 显示标题
    display.setTextSize(1);
    display.setCursor(0, 0);
    display.println("CarbonSentry v1.1");

    // 显示浓度值
    display.setTextSize(3);
    display.setCursor(0, 16);
    display.print(coConcentration, 1);
    display.setTextSize(1);
    display.print(" ppm");

    // 显示状态
    display.setTextSize(1);
    display.setCursor(0, 48);
    if (alarmMuted && coConcentration < THRESHOLD_DANGER) {
        display.print("[MUTED] ");
    }

    if (coConcentration >= THRESHOLD_DANGER) {
        display.setTextColor(SSD1306_BLACK, SSD1306_WHITE);
        display.print(" DANGER!");
    }
    else if (coConcentration >= THRESHOLD_WARNING) {
        display.print(" WARNING");
    }
    else {
        display.print(" NORMAL");
    }

    // 显示温度
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(100, 0);
    display.print(temperature, 0);
    display.print("C");

    display.display();
}
