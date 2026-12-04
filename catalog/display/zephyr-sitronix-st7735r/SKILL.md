---
name: zephyr-sitronix-st7735r
description: "Bring up or diagnose sitronix,st7735r (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# sitronix,st7735r

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `sitronix,st7735r`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 sitronix,st7735r.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/sitronix%2Cst7735r.yaml)
  继承定义：`mipi-dbi-spi-device.yaml`、`display-controller.yaml`。
  - `x-offset`：int；必填。
  - `y-offset`：int；必填。
  - `madctl`：int；default=0。
  - `colmod`：int；default=6。
  - `pwctr1`：uint8-array；default=[180, 20, 4]。
  - `pwctr2`：uint8-array；default=[192]。
  - `pwctr3`：uint8-array；default=[10, 0]。
  - `pwctr4`：uint8-array；default=[138, 38]。
  - `pwctr5`：uint8-array；default=[138, 238]。
  - `gamctrp1`：uint8-array；必填。
  - `gamctrn1`：uint8-array；必填。
  - `frmctr1`：uint8-array；default=[5, 58, 58]。
  - `frmctr2`：uint8-array；default=[5, 58, 58]。
  - `frmctr3`：uint8-array；default=[5, 58, 58, 5, 58, 58]。
  - `caset`：uint8-array；default=[0, 0, 0, 127]。
  - `raset`：uint8-array；default=[0, 0, 0, 159]。
  - `vmctr1`：int；default=10。
  - `invctr`：int；default=7。
  - `inversion-on`：boolean。
  - `rgb-is-inverted`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT sitronix_st7735r`，追踪初始化返回值和首次事务。
- [display_st7735r.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/display/display_st7735r.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
