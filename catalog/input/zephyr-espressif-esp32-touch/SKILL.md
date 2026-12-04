---
name: zephyr-espressif-esp32-touch
description: "Bring up or diagnose espressif,esp32-touch (input) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# espressif,esp32-touch

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `espressif,esp32-touch`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 espressif,esp32-touch-sensor.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/input/espressif%2Cesp32-touch-sensor.yaml)
  继承定义：`base.yaml`。
  - `debounce-interval-ms`：int；default=30。
  - `href-microvolt`：int；default=2700000；enum=[2400000, 2500000, 2500000, 2700000]。
  - `lref-microvolt`：int；default=500000；enum=[500000, 600000, 700000, 800000]。
  - `href-atten-microvolt`：int；default=1000000；enum=[1500000, 1000000, 500000, 0]。
  - `filter-mode`：int；default=2。
  - `filter-debounce-cnt`：int；default=1。
  - `filter-noise-thr`：int；default=0。
  - `filter-jitter-step`：int；default=4。
  - `filter-smooth-level`：int；default=1。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT espressif_esp32_touch`，追踪初始化返回值和首次事务。
- [input_esp32_touch_sensor.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/input/input_esp32_touch_sensor.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
