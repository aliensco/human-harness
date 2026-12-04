---
name: zephyr-ftdi-ft800
description: "Bring up or diagnose ftdi,ft800 (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ftdi,ft800

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ftdi,ft800`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ftdi,ft800.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/ftdi%2Cft800.yaml)
  继承定义：`spi-device.yaml`。
  - `irq-gpios`：phandle-array。
  - `pclk`：int；必填。
  - `pclk-pol`：int；必填。
  - `cspread`：int；必填。
  - `swizzle`：int；必填。
  - `vsize`：int；必填。
  - `voffset`：int；必填。
  - `vcycle`：int；必填。
  - `vsync0`：int；必填。
  - `vsync1`：int；必填。
  - `hsize`：int；必填。
  - `hoffset`：int；必填。
  - `hcycle`：int；必填。
  - `hsync0`：int；必填。
  - `hsync1`：int；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ftdi_ft800`，追踪初始化返回值和首次事务。
- [ft8xx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/misc/ft8xx/ft8xx.c)
- [ft8xx_drv.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/misc/ft8xx/ft8xx_drv.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
