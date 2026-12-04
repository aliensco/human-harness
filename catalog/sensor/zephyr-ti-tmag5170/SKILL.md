---
name: zephyr-ti-tmag5170
description: "Bring up or diagnose ti,tmag5170 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,tmag5170

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,tmag5170`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,tmag5170.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/ti%2Ctmag5170.yaml)
  继承定义：`sensor-device.yaml`、`spi-device.yaml`。
  - `int-gpios`：phandle-array。
  - `operating-mode`：int；必填；enum=[1, 2, 3, 4]。
  - `magnetic-channels`：string；default="XYZ"；enum=["None", "X", "Y", "XY", "Z", "ZX", "YZ", "XYZ", "XYX", "YXY", "YZY", "ZYZ", "ZXZ", "XZX", "XYZYX", "XYZZYX"]。
  - `x-range`：int；default=0；enum=[0, 1, 2]。
  - `y-range`：int；default=0；enum=[0, 1, 2]。
  - `z-range`：int；default=0；enum=[0, 1, 2]。
  - `oversampling`：int；default=1；enum=[1, 2, 4, 8, 16, 32]。
  - `enable-temperature-channel`：boolean。
  - `magnet-type`：string；default="None"；enum=["None", "NdBFe", "SmCo", "Ceramic"]。
  - `angle-measurement`：string；default="None"；enum=["None", "XY", "YZ", "XZ"]。
  - `disable-temperature-oversampling`：boolean。
  - `sleep-time`：int；default=1；enum=[1, 5, 10, 15, 20, 30, 50, 100, 500, 1000]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ti_tmag5170`，追踪初始化返回值和首次事务。
- [tmag5170.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/ti/tmag5170/tmag5170.c)
- [tmag5170_trigger.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/ti/tmag5170/tmag5170_trigger.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_AMBIENT_TEMP`、`SENSOR_CHAN_MAGN_X`、`SENSOR_CHAN_MAGN_XYZ`、`SENSOR_CHAN_MAGN_Y`、`SENSOR_CHAN_MAGN_Z`、`SENSOR_CHAN_ROTATION`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
