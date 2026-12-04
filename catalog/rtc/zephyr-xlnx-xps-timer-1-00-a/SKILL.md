---
name: zephyr-xlnx-xps-timer-1-00-a
description: "Bring up or diagnose xlnx,xps-timer-1.00.a (rtc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# xlnx,xps-timer-1.00.a

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `xlnx,xps-timer-1.00.a`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 xlnx,xps-timer-1.00.a.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/rtc/xlnx%2Cxps-timer-1.00.a.yaml)
  继承定义：`rtc.yaml`。
  - `clock-frequency`：继承类型；必填。
  - `xlnx,count-width`：int；必填；enum=[8, 16, 32]。
  - `xlnx,gen0-assert`：int；enum=[0, 1]。
  - `xlnx,gen1-assert`：int；enum=[0, 1]。
  - `xlnx,one-timer-only`：int；必填；enum=[0, 1]。
  - `xlnx,trig0-assert`：int；enum=[0, 1]。
  - `xlnx,trig1-assert`：int；enum=[0, 1]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT xlnx_xps_timer_1_00_a`，追踪初始化返回值和首次事务。
- [counter_xlnx_axi_timer.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/counter/counter_xlnx_axi_timer.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
