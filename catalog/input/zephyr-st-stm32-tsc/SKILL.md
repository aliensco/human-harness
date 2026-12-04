---
name: zephyr-st-stm32-tsc
description: "Bring up or diagnose st,stm32-tsc (input) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stm32-tsc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stm32-tsc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stm32-tsc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/input/st%2Cstm32-tsc.yaml)
  继承定义：`base.yaml`、`pinctrl-device.yaml`、`reset-device.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `resets`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `st,pulse-generator-prescaler`：int；必填；enum=[1, 2, 4, 8, 16, 32, 64, 128]。
  - `st,charge-transfer-pulse-high`：int；必填；enum=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]。
  - `st,charge-transfer-pulse-low`：int；必填；enum=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]。
  - `st,spread-spectrum`：boolean。
  - `st,spread-spectrum-prescaler`：int；必填；enum=[1, 2]。
  - `st,spread-spectrum-deviation`：int；必填。
  - `st,max-count-value`：int；必填；enum=[255, 511, 1023, 2047, 4095, 8191, 16383, 32767]。
  - `st,synced-acquisition`：boolean。
  - `st,syncpol-rising`：boolean。
  - `st,iodef-float`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_stm32_tsc`，追踪初始化返回值和首次事务。
- [input_tsc_keys.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/input/input_tsc_keys.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
