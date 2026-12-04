---
name: zephyr-st-ism330dhcx
description: "Bring up or diagnose st,ism330dhcx (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,ism330dhcx

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,ism330dhcx`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,ism330dhcx-i2c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Cism330dhcx-i2c.yaml)
  继承定义：`i2c-device.yaml`、`st,ism330dhcx-common.yaml`。

- [核对 st,ism330dhcx-spi.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Cism330dhcx-spi.yaml)
  继承定义：`spi-device.yaml`、`st,ism330dhcx-common.yaml`。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_ism330dhcx`，追踪初始化返回值和首次事务。
- [ism330dhcx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/ism330dhcx/ism330dhcx.c)
- [ism330dhcx_i2c.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/ism330dhcx/ism330dhcx_i2c.c)
- [ism330dhcx_shub.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/ism330dhcx/ism330dhcx_shub.c)
- [ism330dhcx_spi.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/ism330dhcx/ism330dhcx_spi.c)
- [ism330dhcx_trigger.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/ism330dhcx/ism330dhcx_trigger.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_ACCEL_X`、`SENSOR_CHAN_ACCEL_XYZ`、`SENSOR_CHAN_ACCEL_Y`、`SENSOR_CHAN_ACCEL_Z`、`SENSOR_CHAN_AMBIENT_TEMP`、`SENSOR_CHAN_DIE_TEMP`、`SENSOR_CHAN_GYRO_X`、`SENSOR_CHAN_GYRO_XYZ`、`SENSOR_CHAN_GYRO_Y`、`SENSOR_CHAN_GYRO_Z`、`SENSOR_CHAN_HUMIDITY`、`SENSOR_CHAN_MAGN_X`、`SENSOR_CHAN_MAGN_XYZ`、`SENSOR_CHAN_MAGN_Y`、`SENSOR_CHAN_MAGN_Z`、`SENSOR_CHAN_PRESS`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
