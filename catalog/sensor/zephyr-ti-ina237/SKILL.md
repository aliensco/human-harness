---
name: zephyr-ti-ina237
description: "Bring up or diagnose ti,ina237 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,ina237

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,ina237`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,ina237.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/ti%2Cina237.yaml)
  继承定义：`ti,ina23x-common.yaml`。
  - `config`：int；default=0。
  - `adc-config`：int；default=0。
  - `alert-config`：int。
  - `adc-mode`：string；default="Temperature, bus, and shunt voltage continuous"；enum=["Shutdown single shot", "Bus Voltage single shot", "Shunt Voltage single shot", "Bus and Shunt Voltage single shot", "Temperature Single shot", "Temperature and bus voltage single shot", "Temperature and shunt voltage single shot", "Temperature, bus, and shunt voltage single shot", "Shutdown continuous", "Bus voltage continuous", "Shunt voltage continuous", "Bus and shunt voltage continuous", "Temperature continuous", "Temperature and bus voltage continuous", "Temperature and shunt voltage continuous", "Temperature, bus, and shunt voltage continuous"]。
  - `vbus-conversion-time-us`：int；default=1052；enum=[50, 84, 150, 280, 540, 1052, 2074, 4120]。
  - `vshunt-conversion-time-us`：int；default=1052；enum=[50, 84, 150, 280, 540, 1052, 2074, 4120]。
  - `temp-conversion-time-us`：int；default=1052；enum=[50, 84, 150, 280, 540, 1052, 2074, 4120]。
  - `avg-count`：int；default=1；enum=[1, 4, 16, 64, 128, 256, 512, 1024]。
  - `high-precision`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ti_ina237`，追踪初始化返回值和首次事务。
- [ina237.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/ti/ina23x/ina237.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_CURRENT`、`SENSOR_CHAN_DIE_TEMP`、`SENSOR_CHAN_POWER`、`SENSOR_CHAN_VOLTAGE`、`SENSOR_CHAN_VSHUNT`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
