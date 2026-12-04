---
name: zephyr-ite-it51xxx-adc
description: "Bring up or diagnose ite,it51xxx-adc (adc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ite,it51xxx-adc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ite,it51xxx-adc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ite,it51xxx-adc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/adc/ite%2Cit51xxx-adc.yaml)
  继承定义：`adc-controller.yaml`、`pinctrl-device.yaml`。
  - `interrupts`：继承类型；必填。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `#io-channel-cells`：继承类型；const=1。
  - `channel-count`：int；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ite_it51xxx_adc`，追踪初始化返回值和首次事务。
- [adc_ite_it51xxx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/adc/adc_ite_it51xxx.c)

## 真机首测与复验

在该输入的额定范围内接入已知参考电压，同时用万用表实测输入。

记录原始码、参考电压、增益及换算误差，误差满足项目要求。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
