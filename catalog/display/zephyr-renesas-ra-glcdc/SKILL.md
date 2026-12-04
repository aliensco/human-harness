---
name: zephyr-renesas-ra-glcdc
description: "Bring up or diagnose renesas,ra-glcdc (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# renesas,ra-glcdc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `renesas,ra-glcdc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 renesas,ra-glcdc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/renesas%2Cra-glcdc.yaml)
  继承定义：`display-controller.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `pinctrl-0`：继承类型。
  - `interrupts`：继承类型；必填。
  - `interrupt-names`：string-array；必填。
  - `backlight-gpios`：phandle-array。
  - `output-pin-hsync`：string；enum=["TCON_PIN_NONE", "TCON_PIN_0", "TCON_PIN_1", "TCON_PIN_2", "TCON_PIN_3"]。
  - `output-pin-vsync`：string；enum=["TCON_PIN_NONE", "TCON_PIN_0", "TCON_PIN_1", "TCON_PIN_2", "TCON_PIN_3"]。
  - `output-pin-de`：string；enum=["TCON_PIN_NONE", "TCON_PIN_0", "TCON_PIN_1", "TCON_PIN_2", "TCON_PIN_3"]。
  - `output-clock-divisor`：int；enum=[1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 16, 24, 32]。
  - `output-endian`：string；enum=["LITTLE", "BIG"]。
  - `output-color-oder`：string；enum=["RGB", "GBR"]。
  - `output-data-signal-polarity`：string；enum=["LOACTIVE", "HIACTIVE"]。
  - `output-signal-sync-edge`：string；enum=["FALLING", "RISING"]。
  - `input-pixel-format`：int；必填。
  - `output-pixel-format`：int；必填。
  - `def-back-color-alpha`：int。
  - `def-back-color-red`：int。
  - `def-back-color-green`：int。
  - `def-back-color-blue`：int。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT renesas_ra_glcdc`，追踪初始化返回值和首次事务。
- [display_renesas_ra.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/display/display_renesas_ra.c)

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
