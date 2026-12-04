---
name: zephyr-nxp-kinetis-dac32
description: "Bring up or diagnose nxp,kinetis-dac32 (dac) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,kinetis-dac32

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,kinetis-dac32`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,kinetis-dac32.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/dac/nxp%2Ckinetis-dac32.yaml)
  继承定义：`dac-controller.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `voltage-reference`：int；必填。
  - `low-power-mode`：boolean。
  - `buffered`：boolean。
  - `#io-channel-cells`：继承类型；const=1。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_kinetis_dac32`，追踪初始化返回值和首次事务。
- [dac_mcux_dac32.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/dac/dac_mcux_dac32.c)

## 真机首测与复验

断开负载，按手册选取两个允许的输出码，分别测量输出电压。

输出随码值按预期变化，实测值满足项目容差。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
