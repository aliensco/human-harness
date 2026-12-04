---
name: zephyr-st-stm32-adc
description: "Bring up or diagnose st,stm32-adc (adc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stm32-adc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stm32-adc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stm32-adc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/adc/st%2Cstm32-adc.yaml)
  继承定义：`adc-controller.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `#io-channel-cells`：继承类型；const=1。
  - `st,adc-clock-source`：string；必填；enum=["SYNC", "ASYNC"]。
  - `st,adc-prescaler`：int；必填；enum=[1, 2, 4, 6, 8, 10, 12, 16, 32, 64, 128, 256]。
  - `vref-mv`：int；default=3300。
  - `resolutions`：array；必填。
  - `sampling-times`：array；必填。
  - `num-sampling-time-common-channels`：int。
  - `st,adc-sequencer`：string；必填；enum=["NOT_FULLY_CONFIGURABLE", "FULLY_CONFIGURABLE"]。
  - `st,adc-oversampler`：string；必填；enum=["OVERSAMPLER_NONE", "OVERSAMPLER_MINIMAL", "OVERSAMPLER_EXTENDED"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_stm32_adc`，追踪初始化返回值和首次事务。
- [adc_stm32.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/adc/adc_stm32.c)

## 真机首测与复验

在该输入的额定范围内接入已知参考电压，同时用万用表实测输入。

记录原始码、参考电压、增益及换算误差，误差满足项目要求。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
