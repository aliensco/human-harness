---
name: zephyr-renesas-ra-pwm
description: "Bring up or diagnose renesas,ra-pwm (pwm) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# renesas,ra-pwm

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `renesas,ra-pwm`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 renesas,ra-pwm.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/pwm/renesas%2Cra-pwm.yaml)
  继承定义：`pwm-controller.yaml`、`base.yaml`、`pinctrl-device.yaml`。
  - `divider`：int；必填。
  - `channel`：int；必填。
  - `clocks`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `interrupt-names`：继承类型；必填。
  - `renesas-elcs`：phandle-array。
  - `renesas-elc-names`：string-array。
  - `start-source`：string；enum=["GPT_SOURCE_NONE", "GPT_SOURCE_GPT_A", "GPT_SOURCE_GPT_B", "GPT_SOURCE_GPT_C", "GPT_SOURCE_GPT_D", "GPT_SOURCE_GPT_E", "GPT_SOURCE_GPT_F", "GPT_SOURCE_GPT_G", "GPT_SOURCE_GPT_H"]。
  - `stop-source`：string；enum=["GPT_SOURCE_NONE", "GPT_SOURCE_GPT_A", "GPT_SOURCE_GPT_B", "GPT_SOURCE_GPT_C", "GPT_SOURCE_GPT_D", "GPT_SOURCE_GPT_E", "GPT_SOURCE_GPT_F", "GPT_SOURCE_GPT_G", "GPT_SOURCE_GPT_H"]。
  - `#pwm-cells`：继承类型；const=3。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT renesas_ra_pwm`，追踪初始化返回值和首次事务。
- [pwm_renesas_ra.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/pwm/pwm_renesas_ra.c)

## 真机首测与复验

先断开执行器，用逻辑分析仪测一个已知周期的低占空比输出。

实测频率、极性和脉宽与配置一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
