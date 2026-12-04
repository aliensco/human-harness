---
name: zephyr-onnn-lc709203f
description: "Bring up or diagnose onnn,lc709203f (fuel-gauge) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# onnn,lc709203f

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `onnn,lc709203f`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 onnn,lc709203f.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/fuel-gauge/onnn%2Clc709203f.yaml)
  继承定义：`i2c-device.yaml`、`fuel-gauge.yaml`。
  - `initial-rsoc`：boolean。
  - `apa`：string；必填；enum=["100mAh", "200mAh", "500mAh", "1000mAh", "2000mAh", "3000mAh"]。
  - `battery-profile`：int；enum=[0, 1]。
  - `thermistor`：boolean。
  - `thermistor-b-value`：int；default=3380。
  - `apt`：int；default=30。
  - `thermistor-mode`：int；default=1；enum=[0, 1]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT onnn_lc709203f`，追踪初始化返回值和首次事务。
- [emul_lc709203f.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/fuel_gauge/lc709203f/emul_lc709203f.c)
- [lc709203f.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/fuel_gauge/lc709203f/lc709203f.c)

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
