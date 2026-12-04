---
name: zephyr-nuvoton-npcx-power-psl
description: "Bring up or diagnose nuvoton,npcx-power-psl (power) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nuvoton,npcx-power-psl

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nuvoton,npcx-power-psl`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nuvoton,npcx-power-psl.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/power/nuvoton%2Cnpcx-power-psl.yaml)
  继承定义：`base.yaml`、`pinctrl-device.yaml`。
  - `enable-gpios`：phandle-array；必填。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
