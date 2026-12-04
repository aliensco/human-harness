---
name: zephyr-maxim-max20335-charger
description: "Bring up or diagnose maxim,max20335-charger (charger) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# maxim,max20335-charger

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `maxim,max20335-charger`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 maxim,max20335-charger.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/charger/maxim%2Cmax20335-charger.yaml)
  继承定义：`battery.yaml`。
  - `constant-charge-voltage-max-microvolt`：继承类型；必填；enum=[4050000, 4100000, 4150000, 4200000, 4250000, 4300000, 4350000, 4400000, 4450000, 4500000, 4550000, 4600000]。
  - `chgin-to-sys-current-limit-microamp`：int；必填；enum=[0, 100000, 500000, 1000000]。
  - `system-voltage-min-threshold-microvolt`：int；必填；enum=[3600000, 3700000, 3800000, 3900000, 4000000, 4100000, 4200000, 4300000]。
  - `re-charge-threshold-microvolt`：int；必填；enum=[70000, 120000, 170000, 220000]。
  - `thermistor-monitoring-mode`：string；必填；enum=["disabled", "thermistor", "JEITA-1", "JEITA-2"]。
  - `int-gpios`：phandle-array；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT maxim_max20335_charger`，追踪初始化返回值和首次事务。
- [charger_max20335.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/charger/charger_max20335.c)

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
