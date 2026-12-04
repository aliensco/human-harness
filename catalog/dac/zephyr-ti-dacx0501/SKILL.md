---
name: zephyr-ti-dacx0501
description: "Bring up or diagnose ti,dacx0501 (dac) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,dacx0501

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,dacx0501`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,dacx0501.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/dac/ti%2Cdacx0501.yaml)
  继承定义：`base.yaml`。
  - `voltage-reference`：string；必填；enum=["internal", "external"]。
  - `output-gain`：string；必填；enum=["mul2", "mul1", "div2"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ti_dacx0501`，追踪初始化返回值和首次事务。
- [dac_dacx0501.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/dac/dac_dacx0501.c)

## 真机首测与复验

断开负载，按手册选取两个允许的输出码，分别测量输出电压。

输出随码值按预期变化，实测值满足项目容差。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
