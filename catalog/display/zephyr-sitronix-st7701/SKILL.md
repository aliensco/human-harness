---
name: zephyr-sitronix-st7701
description: "Bring up or diagnose sitronix,st7701 (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# sitronix,st7701

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `sitronix,st7701`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 sitronix,st7701.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/sitronix%2Cst7701.yaml)
  继承定义：`mipi-dsi-device.yaml`、`display-controller.yaml`。
  - `reset-gpios`：phandle-array。
  - `bl-gpios`：phandle-array。
  - `rotation`：int；default=0；enum=[0, 90, 180, 270]。
  - `gip-e0`：uint8-array。
  - `gip-e1`：uint8-array。
  - `gip-e2`：uint8-array。
  - `gip-e3`：uint8-array。
  - `gip-e4`：uint8-array。
  - `gip-e5`：uint8-array。
  - `gip-e6`：uint8-array。
  - `gip-e7`：uint8-array。
  - `gip-e8`：uint8-array。
  - `gip-eb`：uint8-array。
  - `gip-ec`：uint8-array。
  - `gip-ed`：uint8-array。
  - `pvgamctrl`：uint8-array。
  - `nvgamctrl`：uint8-array。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT sitronix_st7701`，追踪初始化返回值和首次事务。
- [display_st7701.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/display/display_st7701.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
