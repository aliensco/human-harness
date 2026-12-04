---
name: zephyr-st-stmpe811
description: "Bring up or diagnose st,stmpe811 (input) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stmpe811

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stmpe811`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stmpe811.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/input/st%2Cstmpe811.yaml)
  继承定义：`i2c-device.yaml`、`touchscreen-common.yaml`。
  - `int-gpios`：phandle-array。
  - `raw-x-min`：int。
  - `raw-y-min`：int。
  - `raw-x-max`：int。
  - `raw-y-max`：int。
  - `panel-driver-settling-time-us`：int；必填；enum=[10, 100, 500, 1000, 5000, 10000, 50000, 100000]。
  - `touch-detect-delay-us`：int；必填；enum=[10, 50, 100, 500, 1000, 5000, 10000, 50000]。
  - `touch-average-control`：int；必填；enum=[1, 2, 4, 8]。
  - `tracking-index`：int；必填；enum=[0, 4, 8, 16, 32, 64, 92, 127]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_stmpe811`，追踪初始化返回值和首次事务。
- [input_stmpe811.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/input/input_stmpe811.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
