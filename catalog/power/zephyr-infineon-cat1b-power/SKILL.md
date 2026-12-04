---
name: zephyr-infineon-cat1b-power
description: "Bring up or diagnose infineon,cat1b-power (power) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# infineon,cat1b-power

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `infineon,cat1b-power`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 infineon,cat1b-power.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/power/infineon%2Ccat1b-power.yaml)
  继承定义：`base.yaml`。
  - `power-profile`：string；enum=["POWER_PROFILE_0", "POWER_PROFILE_1", "POWER_PROFILE_2A", "POWER_PROFILE_2B", "POWER_PROFILE_3"]。

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
