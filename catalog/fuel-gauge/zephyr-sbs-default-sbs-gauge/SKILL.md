---
name: zephyr-sbs-default-sbs-gauge
description: "Bring up or diagnose sbs,default-sbs-gauge (fuel-gauge) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# sbs,default-sbs-gauge

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `sbs,default-sbs-gauge`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 sbs,default-sbs-gauge.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/fuel-gauge/sbs%2Cdefault-sbs-gauge.yaml)
  继承定义：`sbs,sbs-gauge-new-api.yaml`、`battery-cutoff.yaml`。
  - `battery-cutoff-reg-addr`：继承类型；default=0。
  - `battery-cutoff-payload`：继承类型；default=[16, 16]。

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
