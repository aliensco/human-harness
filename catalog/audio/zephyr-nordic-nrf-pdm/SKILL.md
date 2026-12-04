---
name: zephyr-nordic-nrf-pdm
description: "Bring up or diagnose nordic,nrf-pdm (audio) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nordic,nrf-pdm

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nordic,nrf-pdm`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nordic,nrf-pdm.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/audio/nordic%2Cnrf-pdm.yaml)
  继承定义：`base.yaml`、`pinctrl-device.yaml`、`memory-region.yaml`、`nordic-clockpin.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `clock-source`：string；default="PCLK32M_HFXO"；enum=["PCLK32M", "PCLK32M_HFXO", "ACLK"]。
  - `queue-size`：int；default=4。

## 真机首测与复验

在允许的输入幅度或低输出音量下传输已知频率样本，检查采样率与通道顺序。

测得频率、声道和样本长度与测试信号一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
