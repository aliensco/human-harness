---
name: zephyr-invensense-icp201xx
description: "Bring up or diagnose invensense,icp201xx (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# invensense,icp201xx

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `invensense,icp201xx`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 invensense,icp201xx-i2c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/invensense%2Cicp201xx-i2c.yaml)
  继承定义：`i2c-device.yaml`、`invensense,icp201xx.yaml`。

- [核对 invensense,icp201xx-spi.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/invensense%2Cicp201xx-spi.yaml)
  继承定义：`spi-device.yaml`、`invensense,icp201xx.yaml`。

- [核对 invensense,icp201xx.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/invensense%2Cicp201xx.yaml)
  继承定义：`sensor-device.yaml`。
  - `int-gpios`：phandle-array。
  - `op-mode`：string；default="mode0"；enum=["mode0", "mode1", "mode2", "mode3", "mode4"]。
  - `drive-strength`：string；default="current_12mA_1_8V"；enum=["current_2mA_1_8V", "current_4mA_1_8V", "current_8mA_1_8V", "current_12mA_1_8V", "current_2mA_1_2V", "current_4mA_1_2V", "current_6mA_1_2V", "current_8mA_1_2V"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT invensense_icp201xx`，追踪初始化返回值和首次事务。
- [icp201xx_drv.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/tdk/icp201xx/icp201xx_drv.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_ALTITUDE`、`SENSOR_CHAN_AMBIENT_TEMP`、`SENSOR_CHAN_PRESS`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
