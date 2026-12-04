---
name: zephyr-vishay-veml7700
description: "Bring up or diagnose vishay,veml7700 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# vishay,veml7700

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `vishay,veml7700`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 vishay,veml7700.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/vishay%2Cveml7700.yaml)
  继承定义：`sensor-device.yaml`、`i2c-device.yaml`。
  - `psm-mode`：int；default=0；enum=[0, 1, 3, 5, 7]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT vishay_veml7700`，追踪初始化返回值和首次事务。
- [veml7700.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/vishay/veml7700/veml7700.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_LIGHT`、`SENSOR_CHAN_VEML7700_INTERRUPT`、`SENSOR_CHAN_VEML7700_RAW_COUNTS`、`SENSOR_CHAN_VEML7700_WHITE_RAW_COUNTS`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
