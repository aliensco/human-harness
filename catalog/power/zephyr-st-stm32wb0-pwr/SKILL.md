---
name: zephyr-st-stm32wb0-pwr
description: "Bring up or diagnose st,stm32wb0-pwr (power) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stm32wb0-pwr

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stm32wb0-pwr`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stm32wb0-pwr.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/power/st%2Cstm32wb0-pwr.yaml)
  继承定义：`st,stm32-pwr.yaml`。
  - `smps-mode`：string；必填；enum=["OFF", "PRECHARGE", "RUN"]。
  - `smps-bom`：int；enum=[1, 2, 3]。
  - `smps-clock-prescaler`：int；default=4；enum=[2, 4]。
  - `smps-lp-floating`：boolean。
  - `smps-current-limit`：string；default="20"；enum=["2_5", "5", "10", "20"]。
  - `smps-output-voltage`：string；default="1V40"；enum=["1V20", "1V25", "1V30", "1V35", "1V40", "1V45", "1V50", "1V55", "1V60", "1V65", "1V70", "1V75", "1V80", "1V85", "1V90", "1V95"]。

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
