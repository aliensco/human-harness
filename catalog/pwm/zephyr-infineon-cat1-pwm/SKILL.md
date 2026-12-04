---
name: zephyr-infineon-cat1-pwm
description: "Bring up or diagnose infineon,cat1-pwm (pwm) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# infineon,cat1-pwm

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `infineon,cat1-pwm`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 infineon,cat1-pwm.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/pwm/infineon%2Ccat1-pwm.yaml)
  继承定义：`pwm-controller.yaml`、`pinctrl-device.yaml`、`infineon,system-interrupts.yaml`。
  - `reg`：array；必填。
  - `interrupts`：array。
  - `system-interrupts`：继承类型。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `resolution`：int。
  - `divider-type`：int；必填。
  - `divider-sel`：int；必填。
  - `divider-val`：int；必填。
  - `#pwm-cells`：继承类型；const=3。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT infineon_cat1_pwm`，追踪初始化返回值和首次事务。
- [pwm_ifx_cat1.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/pwm/pwm_ifx_cat1.c)

## 真机首测与复验

先断开执行器，用逻辑分析仪测一个已知周期的低占空比输出。

实测频率、极性和脉宽与配置一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
