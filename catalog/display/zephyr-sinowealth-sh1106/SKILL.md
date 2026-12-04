---
name: zephyr-sinowealth-sh1106
description: "Bring up or diagnose sinowealth,sh1106 (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# sinowealth,sh1106

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `sinowealth,sh1106`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 sinowealth,sh1106-i2c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/sinowealth%2Csh1106-i2c.yaml)
  继承定义：`solomon,ssd1306fb-common.yaml`、`i2c-device.yaml`。

- [核对 sinowealth,sh1106-spi.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/sinowealth%2Csh1106-spi.yaml)
  继承定义：`solomon,ssd1306fb-common.yaml`、`spi-device.yaml`。
  - `data-cmd-gpios`：phandle-array；必填。

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
