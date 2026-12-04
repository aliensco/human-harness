---
name: zephyr-nxp-imx-tmr
description: "Bring up or diagnose nxp,imx-tmr (counter) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,imx-tmr

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,imx-tmr`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,imx-tmr.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/counter/nxp%2Cimx-tmr.yaml)
  继承定义：`base.yaml`。
  - `channel`：int；必填；enum=[0, 1, 2, 3]。
  - `mode`：string；必填；enum=["kQTMR_NoOperation", "kQTMR_PriSrcRiseEdge", "kQTMR_PriSrcRiseAndFallEdge", "kQTMR_PriSrcRiseEdgeSecInpHigh", "kQTMR_QuadCountMode", "kQTMR_PriSrcRiseEdgeSecDir", "kQTMR_SecSrcTrigPriCnt", "kQTMR_CascadeCount"]。
  - `primary-source`：string；必填；enum=["kQTMR_ClockCounter0InputPin", "kQTMR_ClockCounter1InputPin", "kQTMR_ClockCounter2InputPin", "kQTMR_ClockCounter3InputPin", "kQTMR_ClockCounter0Output", "kQTMR_ClockCounter1Output", "kQTMR_ClockCounter2Output", "kQTMR_ClockCounter3Output", "kQTMR_ClockDivide_1", "kQTMR_ClockDivide_2", "kQTMR_ClockDivide_4", "kQTMR_ClockDivide_8", "kQTMR_ClockDivide_16", "kQTMR_ClockDivide_32", "kQTMR_ClockDivide_64", "kQTMR_ClockDivide_128"]。
  - `secondary-source`：string；enum=["kQTMR_Counter0InputPin", "kQTMR_Counter1InputPin", "kQTMR_Counter2InputPin", "kQTMR_Counter3InputPin"]。
  - `filter-count`：int。
  - `filter-period`：int。
  - `freq`：int。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_imx_tmr`，追踪初始化返回值和首次事务。
- [counter_mcux_qtmr.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/counter/counter_mcux_qtmr.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
