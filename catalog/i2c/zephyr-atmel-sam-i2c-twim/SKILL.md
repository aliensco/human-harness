---
name: zephyr-atmel-sam-i2c-twim
description: "Bring up or diagnose atmel,sam-i2c-twim (i2c) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# atmel,sam-i2c-twim

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `atmel,sam-i2c-twim`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 atmel,sam-i2c-twim.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/i2c/atmel%2Csam-i2c-twim.yaml)
  继承定义：`i2c-controller.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `std-clk-slew-lim`：int；必填；enum=[0, 1, 2, 3]。
  - `std-clk-strength-low`：string；必填；enum=["0.5", "1.0", "1.6", "3.1", "6.2", "9.3", "15.5", "21.8"]。
  - `std-data-slew-lim`：int；必填；enum=[0, 1, 2, 3]。
  - `std-data-strength-low`：string；必填；enum=["0.5", "1.0", "1.6", "3.1", "6.2", "9.3", "15.5", "21.8"]。
  - `hs-clk-slew-lim`：int；必填；enum=[0, 1, 2, 3]。
  - `hs-clk-strength-high`：string；必填；enum=["0.5", "1.0", "1.5", "3.0"]。
  - `hs-clk-strength-low`：string；必填；enum=["0.5", "1.0", "1.6", "3.1", "6.2", "9.3", "15.5", "21.8"]。
  - `hs-data-slew-lim`：int；必填；enum=[0, 1, 2, 3]。
  - `hs-data-strength-low`：string；enum=["0.5", "1.0", "1.6", "3.1", "6.2", "9.3", "15.5", "21.8"]。
  - `hs-master-code`：int；必填；enum=[0, 1, 2, 3, 4, 5, 6, 7]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT atmel_sam_i2c_twim`，追踪初始化返回值和首次事务。
- [i2c_sam4l_twim.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/i2c/i2c_sam4l_twim.c)

## 真机首测与复验

选择一个已知良好的对端，在其端口抓取一次具有可识别数据的实际传输。

对端数据、时钟或波特率与请求一致；记录错误码及捕获位置。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
