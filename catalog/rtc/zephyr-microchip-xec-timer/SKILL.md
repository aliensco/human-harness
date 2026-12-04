---
name: zephyr-microchip-xec-timer
description: "Bring up or diagnose microchip,xec-timer (rtc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# microchip,xec-timer

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `microchip,xec-timer`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 microchip,xec-timer.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/rtc/microchip%2Cxec-timer.yaml)
  继承定义：`rtc.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `clock-frequency`：继承类型；必填。
  - `prescaler`：int；必填。
  - `max-value`：int；必填。
  - `girqs`：array；必填。
  - `pcrs`：array；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT microchip_xec_timer`，追踪初始化返回值和首次事务。
- [counter_mchp_xec.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/counter/counter_mchp_xec.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
