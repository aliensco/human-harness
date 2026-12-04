---
name: zephyr-ilitek-ili9342c
description: "Bring up or diagnose ilitek,ili9342c (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ilitek,ili9342c

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ilitek,ili9342c`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ilitek,ili9342c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/ilitek%2Cili9342c.yaml)
  继承定义：`ilitek,ili9xxx-common.yaml`。
  - `gamset`：uint8-array；default=[1]。
  - `ifmode`：uint8-array；default=[64]。
  - `invtr`：uint8-array；default=[0]。
  - `frmctr1`：uint8-array；default=[0, 28]。
  - `disctrl`：uint8-array；default=[10, 128, 29, 4]。
  - `etmod`：uint8-array；default=[7]。
  - `pwctrl1`：uint8-array；default=[9, 9]。
  - `pwctrl2`：uint8-array；default=[0]。
  - `pwctrl3`：uint8-array；default=[178]。
  - `vmctrl1`：uint8-array；default=[242]。
  - `pgamctrl`：uint8-array；default=[0, 5, 8, 4, 19, 10, 52, 138, 70, 7, 14, 10, 27, 29, 15]。
  - `ngamctrl`：uint8-array；default=[0, 34, 37, 4, 15, 6, 56, 86, 75, 5, 12, 10, 55, 58, 15]。
  - `ifctl`：uint8-array；default=[1, 0, 0]。

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
