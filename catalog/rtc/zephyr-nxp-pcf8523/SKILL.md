---
name: zephyr-nxp-pcf8523
description: "Bring up or diagnose nxp,pcf8523 (rtc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,pcf8523

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,pcf8523`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,pcf8523.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/rtc/nxp%2Cpcf8523.yaml)
  继承定义：`rtc-device.yaml`、`i2c-device.yaml`、`pm.yaml`。
  - `quartz-load-femtofarads`：int；default=7000；enum=[7000, 12500]。
  - `clkout-frequency`：int；default=32768；enum=[32768, 16384, 8192, 4096, 1024, 32, 1, 0]。
  - `battery-switch-over`：string；必填；enum=["standard", "direct", "disabled"]。
  - `int1-gpios`：phandle-array。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_pcf8523`，追踪初始化返回值和首次事务。
- [rtc_pcf8523.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/rtc/rtc_pcf8523.c)

## 真机首测与复验

用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。

时间增量及事件偏差满足项目容差，重跑后结果可复现。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
