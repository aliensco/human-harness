---
name: zephyr-silabs-series2-dcdc
description: "Bring up or diagnose silabs,series2-dcdc (regulator) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# silabs,series2-dcdc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `silabs,series2-dcdc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 silabs,series2-dcdc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/regulator/silabs%2Cseries2-dcdc.yaml)
  继承定义：`base.yaml`、`regulator.yaml`。
  - `reg`：继承类型；必填。
  - `regulator-initial-mode`：继承类型；enum=[0, 1]。
  - `regulator-init-microvolt`：继承类型；enum=[1800000, 1900000, 2000000, 2100000, 2200000, 2300000, 2400000]。
  - `silabs,pfmx-peak-current-milliamp`：int；enum=[50, 65, 73, 80, 86, 93, 100, 106, 113, 120]。

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
