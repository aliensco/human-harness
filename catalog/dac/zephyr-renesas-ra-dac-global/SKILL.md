---
name: zephyr-renesas-ra-dac-global
description: "Bring up or diagnose renesas,ra-dac-global (dac) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# renesas,ra-dac-global

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `renesas,ra-dac-global`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 renesas,ra-dac-global.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/dac/renesas%2Cra-dac-global.yaml)
  继承定义：`base.yaml`。
  - `has-internal-output`：boolean。
  - `has-output-amplifier`：boolean。
  - `has-chargepump`：boolean。
  - `has-davrefcr`：boolean。

## 真机首测与复验

断开负载，按手册选取两个允许的输出码，分别测量输出电压。

输出随码值按预期变化，实测值满足项目容差。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
