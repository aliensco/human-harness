---
name: zephyr-ilitek-ili9488
description: "Bring up or diagnose ilitek,ili9488 (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ilitek,ili9488

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ilitek,ili9488`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ilitek,ili9488.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/ilitek%2Cili9488.yaml)
  继承定义：`ilitek,ili9xxx-common.yaml`。
  - `frmctr1`：uint8-array；default=[176, 17]。
  - `disctrl`：uint8-array；default=[2, 2, 59]。
  - `pwctrl1`：uint8-array；default=[14, 14]。
  - `pwctrl2`：uint8-array；default=[67]。
  - `vmctrl`：uint8-array；default=[0, 64, 0, 64]。
  - `pgamctrl`：uint8-array；default=[15, 31, 28, 11, 14, 9, 72, 153, 56, 10, 20, 6, 17, 9, 0]。
  - `ngamctrl`：uint8-array；default=[15, 54, 46, 9, 10, 4, 70, 102, 55, 6, 16, 4, 36, 32, 0]。

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
