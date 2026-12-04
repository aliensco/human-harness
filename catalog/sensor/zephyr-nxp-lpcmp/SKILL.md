---
name: zephyr-nxp-lpcmp
description: "Bring up or diagnose nxp,lpcmp (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,lpcmp

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,lpcmp`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,lpcmp.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/nxp%2Clpcmp.yaml)
  继承定义：`sensor-device.yaml`、`pinctrl-device.yaml`。
  - `interrupts`：继承类型；必填。
  - `reg`：继承类型；必填。
  - `enable-output-pin`：boolean。
  - `use-unfiltered-output`：boolean。
  - `enable-output-invert`：boolean。
  - `hysteresis-level`：int；default=0；enum=[0, 1, 2, 3]。
  - `power-level`：string；default="low"；enum=["low", "high", "nano"]。
  - `function-clock`：string；default="Reserved"；enum=["Reserved", "FRO_16K", "XTAL32K", "CMP_CLOCK"]。
  - `#io-channel-cells`：int；const=2。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_lpcmp`，追踪初始化返回值和首次事务。
- [mcux_lpcmp.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/nxp/mcux_lpcmp/mcux_lpcmp.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_MCUX_LPCMP_OUTPUT`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
