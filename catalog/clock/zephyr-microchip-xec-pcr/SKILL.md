---
name: zephyr-microchip-xec-pcr
description: "Bring up or diagnose microchip,xec-pcr (clock) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# microchip,xec-pcr

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `microchip,xec-pcr`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 microchip,xec-pcr.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/clock/microchip%2Cxec-pcr.yaml)
  继承定义：`clock-controller.yaml`、`pinctrl-device.yaml`、`base.yaml`。
  - `reg`：继承类型；必填。
  - `core-clock-div`：int；必填。
  - `slow-clock-div`：int。
  - `pll-32k-src`：int；必填。
  - `periph-32k-src`：int；必填。
  - `xtal-single-ended`：boolean。
  - `clk32kmon-period-min`：int；必填。
  - `clk32kmon-period-max`：int；必填。
  - `clk32kmon-duty-cycle-var-max`：int；必填。
  - `clk32kmon-valid-min`：int；必填。
  - `xtal-enable-delay-ms`：int；必填；default=300。
  - `pll-lock-timeout-ms`：int；必填；default=30。
  - `clkmon-bypass`：boolean。
  - `internal-osc-disable`：boolean。
  - `#clock-cells`：继承类型；const=3。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT microchip_xec_pcr`，追踪初始化返回值和首次事务。
- [clock_control_mchp_xec.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/clock_control/clock_control_mchp_xec.c)

## 真机首测与复验

核对时钟源及分频链，在可观测的下游计时器或时钟输出上测量频率。

观测到的下游频率与时钟树推导值在项目容差内一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
