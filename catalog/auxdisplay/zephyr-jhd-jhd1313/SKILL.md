---
name: zephyr-jhd-jhd1313
description: "Bring up or diagnose jhd,jhd1313 (auxdisplay) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# jhd,jhd1313

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `jhd,jhd1313`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 jhd,jhd1313.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/auxdisplay/jhd%2Cjhd1313.yaml)
  继承定义：`auxdisplay-device.yaml`、`i2c-device.yaml`。
  - `backlight-addr`：int；default=98。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT jhd_jhd1313`，追踪初始化返回值和首次事务。
- [auxdisplay_jhd1313.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/auxdisplay/auxdisplay_jhd1313.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
