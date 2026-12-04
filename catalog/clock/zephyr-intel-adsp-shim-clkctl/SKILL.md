---
name: zephyr-intel-adsp-shim-clkctl
description: "Bring up or diagnose intel,adsp-shim-clkctl (clock) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# intel,adsp-shim-clkctl

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `intel,adsp-shim-clkctl`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 intel,adsp-shim-clkctl.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/clock/intel%2Cadsp-shim-clkctl.yaml)
  - `adsp-clkctl-clk-wovcro`：int。
  - `adsp-clkctl-clk-lpro`：int。
  - `adsp-clkctl-clk-hpro`：int。
  - `adsp-clkctl-clk-ipll`：int。
  - `adsp-clkctl-freq-enc`：array；必填。
  - `adsp-clkctl-freq-mask`：array。
  - `adsp-clkctl-freq-default`：int；必填。
  - `adsp-clkctl-freq-lowest`：int；必填。
  - `wovcro-supported`：boolean。

## 真机首测与复验

核对时钟源及分频链，在可观测的下游计时器或时钟输出上测量频率。

观测到的下游频率与时钟树推导值在项目容差内一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
