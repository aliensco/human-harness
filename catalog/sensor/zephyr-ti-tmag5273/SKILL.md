---
name: zephyr-ti-tmag5273
description: "Bring up or diagnose ti,tmag5273 (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,tmag5273

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,tmag5273`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,tmag5273.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/ti%2Ctmag5273.yaml)
  继承定义：`sensor-device.yaml`、`i2c-device.yaml`。
  - `operation-mode`：int；default=0；enum=[0, 1]。
  - `axis`：int；default=7；enum=[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]。
  - `temperature`：boolean。
  - `range`：int；default=1；enum=[0, 1, 2]。
  - `int-gpios`：phandle-array。
  - `temperature-coefficient`：int；default=0；enum=[0, 1, 2]。
  - `trigger-conversion-via-int`：boolean。
  - `angle-magnitude-axis`：int；default=0；enum=[0, 1, 2, 3, 4]。
  - `ch-mag-gain-correction`：int；default=0；enum=[0, 1]。
  - `average-mode`：int；default=1；enum=[0, 1, 2, 3, 4, 5]。
  - `crc-enabled`：boolean。
  - `low-noise`：boolean。
  - `ignore-diag-fail`：boolean。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
