---
name: zephyr-worldsemi-ws2812-i2s
description: "Bring up or diagnose worldsemi,ws2812-i2s (led_strip) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# worldsemi,ws2812-i2s

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `worldsemi,ws2812-i2s`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 worldsemi,ws2812-i2s.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/led_strip/worldsemi%2Cws2812-i2s.yaml)
  继承定义：`i2s-device.yaml`、`ws2812.yaml`。
  - `out-active-low`：boolean。
  - `nibble-one`：int；default=14。
  - `nibble-zero`：int；default=8。
  - `lrck-period`：int；default=10。
  - `extra-wait-time`：int；default=300。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT worldsemi_ws2812_i2s`，追踪初始化返回值和首次事务。
- [ws2812_i2s.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/led_strip/ws2812_i2s.c)

## 真机首测与复验

在模块限流配置内用低亮度驱动一个通道，再切换到相邻通道。

颜色、顺序及关断状态与通道映射一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
