---
name: zephyr-raspberrypi-core-supply-regulator
description: "Bring up or diagnose raspberrypi,core-supply-regulator (regulator) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# raspberrypi,core-supply-regulator

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `raspberrypi,core-supply-regulator`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 raspberrypi,core-supply-regulator.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/regulator/raspberrypi%2Ccore-supply-regulator.yaml)
  继承定义：`base.yaml`、`regulator.yaml`。
  - `raspberrypi,brown-out-detection`：boolean。
  - `raspberrypi,brown-out-threshold`：int；default=860000；enum=[473000, 516000, 559000, 602000, 645000, 688000, 731000, 774000, 817000, 860000, 903000, 946000, 989000, 1032000, 1075000, 1118000]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT raspberrypi_core_supply_regulator`，追踪初始化返回值和首次事务。
- [regulator_rpi_pico.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/regulator/regulator_rpi_pico.c)

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
