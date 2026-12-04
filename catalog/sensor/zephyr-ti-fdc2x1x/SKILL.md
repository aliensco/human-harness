---
name: zephyr-ti-fdc2x1x
description: "Bring up or diagnose ti,fdc2x1x (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,fdc2x1x

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,fdc2x1x`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,fdc2x1x.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/ti%2Cfdc2x1x.yaml)
  继承定义：`sensor-device.yaml`、`i2c-device.yaml`。
  - `sd-gpios`：phandle-array。
  - `intb-gpios`：phandle-array。
  - `fdc2x14`：boolean。
  - `autoscan`：boolean。
  - `fref`：int；必填。
  - `rr-sequence`：int；default=0；enum=[0, 1, 2]。
  - `active-channel`：int；default=0；enum=[0, 1, 2, 3]。
  - `deglitch`：int；必填；enum=[1, 4, 5, 7]。
  - `sensor-activate-sel`：string；default="low-power"；enum=["full-current", "low-power"]。
  - `ref-clk-src`：string；default="internal"；enum=["internal", "external"]。
  - `current-drive`：string；default="normal"；enum=["normal", "high"]。
  - `output-gain`：int；default=0；enum=[0, 1, 2, 3]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ti_fdc2x1x`，追踪初始化返回值和首次事务。
- [fdc2x1x.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/ti/fdc2x1x/fdc2x1x.c)
- [fdc2x1x_trigger.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/ti/fdc2x1x/fdc2x1x_trigger.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_FDC2X1X_CAPACITANCE_CH0`、`SENSOR_CHAN_FDC2X1X_CAPACITANCE_CH1`、`SENSOR_CHAN_FDC2X1X_CAPACITANCE_CH2`、`SENSOR_CHAN_FDC2X1X_CAPACITANCE_CH3`、`SENSOR_CHAN_FDC2X1X_FREQ_CH0`、`SENSOR_CHAN_FDC2X1X_FREQ_CH1`、`SENSOR_CHAN_FDC2X1X_FREQ_CH2`、`SENSOR_CHAN_FDC2X1X_FREQ_CH3`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
