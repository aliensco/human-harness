---
name: zephyr-nordic-nrf54l-hfxo
description: "Bring up or diagnose nordic,nrf54l-hfxo (clock) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nordic,nrf54l-hfxo

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nordic,nrf54l-hfxo`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nordic,nrf54l-hfxo.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/clock/nordic%2Cnrf54l-hfxo.yaml)
  继承定义：`fixed-clock.yaml`。
  - `clock-frequency`：继承类型；const=32000000。
  - `startup-time-us`：int；必填。
  - `load-capacitors`：string；enum=["internal", "external"]。
  - `load-capacitance-femtofarad`：int；enum=[4000, 4250, 4500, 4750, 5000, 5250, 5500, 5750, 6000, 6250, 6500, 6750, 7000, 7250, 7500, 7750, 8000, 8250, 8500, 8750, 9000, 9250, 9500, 9750, 10000, 10250, 10500, 10750, 11000, 11250, 11500, 11750, 12000, 12250, 12500, 12750, 13000, 13250, 13500, 13750, 14000, 14250, 14500, 14750, 15000, 15250, 15500, 15750, 16000, 16250, 16500, 16750, 17000]。

## 真机首测与复验

核对时钟源及分频链，在可观测的下游计时器或时钟输出上测量频率。

观测到的下游频率与时钟树推导值在项目容差内一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
