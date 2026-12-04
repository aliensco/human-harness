---
name: zephyr-ite-it8xxx2-pinctrl-func
description: "Bring up or diagnose ite,it8xxx2-pinctrl-func (pinctrl) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ite,it8xxx2-pinctrl-func

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ite,it8xxx2-pinctrl-func`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ite,it8xxx2-pinctrl-func.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/pinctrl/ite%2Cit8xxx2-pinctrl-func.yaml)
  继承定义：`base.yaml`。
  - `func3-gcr`：array。
  - `func3-en-mask`：array。
  - `func3-ext`：array。
  - `func3-ext-mask`：array。
  - `func4-gcr`：array。
  - `func4-en-mask`：array。
  - `volt-sel`：array。
  - `volt-sel-mask`：array。
  - `pp-od-mask`：int。
  - `pullup-mask`：int。
  - `gpio-group`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ite_it8xxx2_pinctrl_func`，追踪初始化返回值和首次事务。
- [pinctrl_ite_it8xxx2.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/pinctrl/pinctrl_ite_it8xxx2.c)

## 真机首测与复验

在原理图上锁定一个无冲突的测试引脚，启用对应外设并观测预期信号。

信号出现在选定引脚，极性与复用功能均符合配置。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
