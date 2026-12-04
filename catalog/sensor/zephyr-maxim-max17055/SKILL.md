---
name: zephyr-maxim-max17055
description: "Bring up or diagnose maxim,max17055 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# maxim,max17055

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `maxim,max17055`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 maxim,max17055.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/maxim%2Cmax17055.yaml)
  继承定义：`sensor-device.yaml`、`i2c-device.yaml`。
  - `design-capacity`：int；必填。
  - `design-voltage`：int；必填。
  - `desired-voltage`：int；必填。
  - `desired-charging-current`：int；必填。
  - `i-chg-term`：int；必填。
  - `rsense-mohms`：int；必填。
  - `v-empty`：int；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT maxim_max17055`，追踪初始化返回值和首次事务。
- [max17055.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/maxim/max17055/max17055.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_GAUGE_AVG_CURRENT`、`SENSOR_CHAN_GAUGE_CYCLE_COUNT`、`SENSOR_CHAN_GAUGE_DESIGN_VOLTAGE`、`SENSOR_CHAN_GAUGE_DESIRED_CHARGING_CURRENT`、`SENSOR_CHAN_GAUGE_DESIRED_VOLTAGE`、`SENSOR_CHAN_GAUGE_FULL_CHARGE_CAPACITY`、`SENSOR_CHAN_GAUGE_NOM_AVAIL_CAPACITY`、`SENSOR_CHAN_GAUGE_REMAINING_CHARGE_CAPACITY`、`SENSOR_CHAN_GAUGE_STATE_OF_CHARGE`、`SENSOR_CHAN_GAUGE_TEMP`、`SENSOR_CHAN_GAUGE_TIME_TO_EMPTY`、`SENSOR_CHAN_GAUGE_TIME_TO_FULL`、`SENSOR_CHAN_GAUGE_VOLTAGE`、`SENSOR_CHAN_MAX17055_VFOCV`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
