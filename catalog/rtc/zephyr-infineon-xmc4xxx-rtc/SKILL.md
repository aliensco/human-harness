---
name: zephyr-infineon-xmc4xxx-rtc
description: "Bring up or diagnose infineon,xmc4xxx-rtc (rtc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# infineon,xmc4xxx-rtc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `infineon,xmc4xxx-rtc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 infineon,xmc4xxx-rtc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/rtc/infineon%2Cxmc4xxx-rtc.yaml)
  继承定义：`rtc-device.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT infineon_xmc4xxx_rtc`，追踪初始化返回值和首次事务。
- [rtc_xmc4xxx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/rtc/rtc_xmc4xxx.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
