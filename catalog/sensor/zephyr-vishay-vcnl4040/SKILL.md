---
name: zephyr-vishay-vcnl4040
description: "Bring up or diagnose vishay,vcnl4040 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# vishay,vcnl4040

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `vishay,vcnl4040`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 vishay,vcnl4040.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/vishay%2Cvcnl4040.yaml)
  继承定义：`sensor-device.yaml`、`i2c-device.yaml`。
  - `int-gpios`：phandle-array。
  - `led-current`：int；default=50；enum=[50, 75, 100, 120, 140, 160, 180, 200]。
  - `led-duty-cycle`：int；default=40；enum=[40, 80, 160, 320]。
  - `proximity-it`：string；default="1"；enum=["1", "1.5", "2", "2.5", "3", "3.5", "4", "8"]。
  - `proximity-trigger`：string；default="disabled"；enum=["disabled", "close", "away", "close-away"]。
  - `als-it`：int；default=80；enum=[80, 160, 320, 640]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT vishay_vcnl4040`，追踪初始化返回值和首次事务。
- [vcnl4040.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/vishay/vcnl4040/vcnl4040.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_LIGHT`、`SENSOR_CHAN_PROX`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
