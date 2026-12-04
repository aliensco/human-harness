---
name: zephyr-gd-gd32-timer
description: "Bring up or diagnose gd,gd32-timer (counter) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# gd,gd32-timer

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `gd,gd32-timer`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 gd,gd32-timer.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/counter/gd%2Cgd32-timer.yaml)
  继承定义：`reset-device.yaml`、`base.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `resets`：继承类型；必填。
  - `channels`：int；必填。
  - `prescaler`：int；default=0。
  - `is-32bit`：boolean。
  - `is-advanced`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT gd_gd32_timer`，追踪初始化返回值和首次事务。
- [counter_gd32_timer.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/counter/counter_gd32_timer.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
