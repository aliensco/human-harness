---
name: zephyr-st-stm32-ltdc
description: "Bring up or diagnose st,stm32-ltdc (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stm32-ltdc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stm32-ltdc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stm32-ltdc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/st%2Cstm32-ltdc.yaml)
  继承定义：`lcd-controller.yaml`、`pinctrl-device.yaml`、`reset-device.yaml`。
  - `disp-on-gpios`：phandle-array。
  - `bl-ctrl-gpios`：phandle-array。
  - `ext-sdram`：phandle。
  - `clocks`：继承类型；必填。
  - `resets`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `pinctrl-0`：继承类型。
  - `def-back-color-red`：int。
  - `def-back-color-green`：int。
  - `def-back-color-blue`：int。
  - `window0-x0`：int。
  - `window0-x1`：int。
  - `window0-y0`：int。
  - `window0-y1`：int。
  - `display-controller`：phandle。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_stm32_ltdc`，追踪初始化返回值和首次事务。
- [display_stm32_ltdc.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/display/display_stm32_ltdc.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
