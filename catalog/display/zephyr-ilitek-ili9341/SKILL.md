---
name: zephyr-ilitek-ili9341
description: "Bring up or diagnose ilitek,ili9341 (display) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ilitek,ili9341

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ilitek,ili9341`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ilitek,ili9341.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/display/ilitek%2Cili9341.yaml)
  继承定义：`ilitek,ili9xxx-common.yaml`。
  - `ifmode`：uint8-array；default=[64]。
  - `ifctl`：uint8-array；default=[1, 0, 0]。
  - `pwctrla`：uint8-array；default=[57, 44, 0, 52, 2]。
  - `pwctrlb`：uint8-array；default=[0, 139, 48]。
  - `pwseqctrl`：uint8-array；default=[85, 1, 35, 1]。
  - `timctrla`：uint8-array；default=[132, 17, 122]。
  - `timctrlb`：uint8-array；default=[0, 0]。
  - `pumpratioctrl`：uint8-array；default=[16]。
  - `enable3g`：uint8-array；default=[2]。
  - `etmod`：uint8-array；default=[6]。
  - `gamset`：uint8-array；default=[1]。
  - `frmctr1`：uint8-array；default=[0, 27]。
  - `disctrl`：uint8-array；default=[10, 130, 39, 4]。
  - `pwctrl1`：uint8-array；default=[33]。
  - `pwctrl2`：uint8-array；default=[16]。
  - `vmctrl1`：uint8-array；default=[49, 60]。
  - `vmctrl2`：uint8-array；default=[192]。
  - `pgamctrl`：uint8-array；default=[15, 34, 31, 10, 14, 6, 77, 118, 59, 3, 14, 4, 19, 14, 12]。
  - `ngamctrl`：uint8-array；default=[12, 35, 38, 4, 16, 4, 57, 36, 75, 3, 11, 11, 51, 55, 15]。

## 真机首测与复验

显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。

四角完整、方向正确，刷新后测试图案仍一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
