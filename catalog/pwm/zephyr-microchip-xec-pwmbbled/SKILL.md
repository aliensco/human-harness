---
name: zephyr-microchip-xec-pwmbbled
description: "Bring up or diagnose microchip,xec-pwmbbled (pwm) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# microchip,xec-pwmbbled

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `microchip,xec-pwmbbled`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 microchip,xec-pwmbbled.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/pwm/microchip%2Cxec-pwmbbled.yaml)
  继承定义：`pwm-controller.yaml`、`base.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `girqs`：array；必填。
  - `pcrs`：array；必填。
  - `clock-select`：string；必填；enum=["PWM_BBLED_CLK_32K", "PWM_BBLED_CLK_48M"]。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `#pwm-cells`：继承类型；const=3。
  - `enable-low-power-32k`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT microchip_xec_pwmbbled`，追踪初始化返回值和首次事务。
- [pwm_mchp_xec_bbled.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/pwm/pwm_mchp_xec_bbled.c)

## 真机首测与复验

先断开执行器，用逻辑分析仪测一个已知周期的低占空比输出。

实测频率、极性和脉宽与配置一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
