---
name: zephyr-nordic-nrf-led-matrix
description: "Bring up or diagnose nordic,nrf-led-matrix (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nordic,nrf-led-matrix

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nordic,nrf-led-matrix`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nordic,nrf-led-matrix.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/nordic%2Cnrf-led-matrix.yaml)
  继承定义：`display-controller.yaml`。
  - `row-gpios`：phandle-array；必填。
  - `col-gpios`：phandle-array；必填。
  - `pixel-mapping`：uint8-array；必填。
  - `refresh-frequency`：int；必填。
  - `timer`：phandle；必填。
  - `pwm`：phandle。
  - `pixel-group-size`：int；必填。

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
