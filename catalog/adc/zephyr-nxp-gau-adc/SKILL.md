---
name: zephyr-nxp-gau-adc
description: "Bring up or diagnose nxp,gau-adc (adc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,gau-adc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,gau-adc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,gau-adc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/adc/nxp%2Cgau-adc.yaml)
  继承定义：`base.yaml`、`adc-controller.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `nxp,clock-divider`：int；default=1。
  - `nxp,power-mode`：string；default="full-bias"；enum=["full-bias", "half-bias"]。
  - `nxp,input-buffer`：boolean。
  - `nxp,calibration-voltage`：string；default="internal"；enum=["internal", "external"]。
  - `#io-channel-cells`：继承类型；const=1。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_gau_adc`，追踪初始化返回值和首次事务。
- [adc_mcux_gau_adc.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/adc/adc_mcux_gau_adc.c)

## 真机首测与复验

在该输入的额定范围内接入已知参考电压，同时用万用表实测输入。

记录原始码、参考电压、增益及换算误差，误差满足项目要求。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
