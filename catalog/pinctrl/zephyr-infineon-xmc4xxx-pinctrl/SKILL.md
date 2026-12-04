---
name: zephyr-infineon-xmc4xxx-pinctrl
description: "Bring up or diagnose infineon,xmc4xxx-pinctrl (pinctrl) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# infineon,xmc4xxx-pinctrl

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `infineon,xmc4xxx-pinctrl`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 infineon,xmc4xxx-pinctrl.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/pinctrl/infineon%2Cxmc4xxx-pinctrl.yaml)
  继承定义：`base.yaml`。
  - `#address-cells`：继承类型；必填；const=1。
  - `#size-cells`：继承类型；必填；const=1。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT infineon_xmc4xxx_pinctrl`，追踪初始化返回值和首次事务。
- [pinctrl_xmc4xxx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/pinctrl/pinctrl_xmc4xxx.c)

## 真机首测与复验

在原理图上锁定一个无冲突的测试引脚，启用对应外设并观测预期信号。

信号出现在选定引脚，极性与复用功能均符合配置。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
