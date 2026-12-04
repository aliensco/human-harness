---
name: zephyr-nordic-nrf-hsfll-local
description: "Bring up or diagnose nordic,nrf-hsfll-local (clock) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nordic,nrf-hsfll-local

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nordic,nrf-hsfll-local`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nordic,nrf-hsfll-local.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/clock/nordic%2Cnrf-hsfll-local.yaml)
  继承定义：`base.yaml`、`fixed-clock.yaml`、`nordic-nrf-ficr-client.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `clock-frequency`：继承类型；enum=[64000000, 80000000, 96000000, 112000000, 128000000, 144000000, 160000000, 176000000, 192000000, 208000000, 224000000, 240000000, 256000000, 272000000, 288000000, 304000000, 320000000, 336000000, 352000000, 368000000, 384000000, 400000000]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nordic_nrf_hsfll_local`，追踪初始化返回值和首次事务。
- [clock_control_nrf_hsfll_local.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/clock_control/clock_control_nrf_hsfll_local.c)

## 真机首测与复验

核对时钟源及分频链，在可观测的下游计时器或时钟输出上测量频率。

观测到的下游频率与时钟树推导值在项目容差内一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
