---
name: zephyr-wolfson-wm8904
description: "Bring up or diagnose wolfson,wm8904 (audio) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# wolfson,wm8904

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `wolfson,wm8904`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 wolfson,wm8904.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/audio/wolfson%2Cwm8904.yaml)
  继承定义：`i2c-device.yaml`。
  - `reg`：继承类型；必填。
  - `clock-source`：string；default="MCLK"；enum=["MCLK", "FLL"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT wolfson_wm8904`，追踪初始化返回值和首次事务。
- [wm8904.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/audio/wm8904.c)

## 真机首测与复验

在允许的输入幅度或低输出音量下传输已知频率样本，检查采样率与通道顺序。

测得频率、声道和样本长度与测试信号一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
