---
name: zephyr-st-lsm6dsv16x
description: "Bring up or diagnose st,lsm6dsv16x (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,lsm6dsv16x

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,lsm6dsv16x`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,lsm6dsv16x-i2c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Clsm6dsv16x-i2c.yaml)
  继承定义：`i2c-device.yaml`、`st,lsm6dsv16x-common.yaml`。

- [核对 st,lsm6dsv16x-i3c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Clsm6dsv16x-i3c.yaml)
  继承定义：`i3c-device.yaml`、`st,lsm6dsv16x-common.yaml`。
  - `int-en-i3c`：boolean。
  - `bus-act-sel-us`：int；default=50；enum=[50, 2, 1000, 25000]。

- [核对 st,lsm6dsv16x-spi.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Clsm6dsv16x-spi.yaml)
  继承定义：`spi-device.yaml`、`st,lsm6dsv16x-common.yaml`。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
