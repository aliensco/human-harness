---
name: zephyr-cirrus-cp9314
description: "Bring up or diagnose cirrus,cp9314 (regulator) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# cirrus,cp9314

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `cirrus,cp9314`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 cirrus,cp9314.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/regulator/cirrus%2Ccp9314.yaml)
  继承定义：`i2c-device.yaml`、`regulator.yaml`。
  - `reg`：继承类型；必填。
  - `cirrus,en-gpios`：phandle-array。
  - `cirrus,pgood-gpios`：phandle-array。
  - `cirrus,initial-switched-capacitor-mode`：string；enum=["2:1", "3:1"]。
  - `cirrus,hw-i2c-lock`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT cirrus_cp9314`，追踪初始化返回值和首次事务。
- [regulator_cp9314.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/regulator/regulator_cp9314.c)

## 真机首测与复验

核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。

实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
