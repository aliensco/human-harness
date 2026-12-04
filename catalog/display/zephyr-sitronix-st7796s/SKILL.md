---
name: zephyr-sitronix-st7796s
description: "Bring up or diagnose sitronix,st7796s (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# sitronix,st7796s

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `sitronix,st7796s`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 sitronix,st7796s.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/sitronix%2Cst7796s.yaml)
  继承定义：`mipi-dbi-spi-device.yaml`、`display-controller.yaml`。
  - `frmctl1`：uint8-array；default=[160, 16]。
  - `frmctl2`：uint8-array；default=[0, 16]。
  - `frmctl3`：uint8-array；default=[0, 16]。
  - `bpc`：uint8-array；default=[2, 2, 0, 4]。
  - `dfc`：uint8-array；default=[128, 2, 59]。
  - `pwr1`：uint8-array；default=[128, 37]。
  - `pwr2`：int；default=19。
  - `pwr3`：int；default=10。
  - `vcmpctl`：int；default=28。
  - `doca`：uint8-array；default=[64, 138, 0, 0, 37, 10, 56, 51]。
  - `pgc`：uint8-array；必填。
  - `ngc`：uint8-array；必填。
  - `madctl`：int；default=0。
  - `color-invert`：boolean。
  - `invert-mode`：string；default="1-dot"；enum=["column", "1-dot", "2-dot"]。
  - `rgb-is-inverted`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT sitronix_st7796s`，追踪初始化返回值和首次事务。
- [display_st7796s.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/display/display_st7796s.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
