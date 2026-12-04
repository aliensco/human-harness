---
name: zephyr-ite-it51xxx-i2c
description: "Bring up or diagnose ite,it51xxx-i2c (i2c) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ite,it51xxx-i2c

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ite,it51xxx-i2c`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ite,it51xxx-i2c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/i2c/ite%2Cit51xxx-i2c.yaml)
  继承定义：`i2c-controller.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `scl-gpios`：phandle-array；必填。
  - `sda-gpios`：phandle-array；必填。
  - `transfer-timeout-ms`：int；default=500。
  - `port-num`：int；必填；enum=[0, 1, 2, 3, 4, 5, 6, 7, 8]。
  - `channel-switch-sel`：int；必填；enum=[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]。
  - `target-enable`：boolean。
  - `target-fifo-mode`：boolean。
  - `target-shared-fifo-mode`：boolean。
  - `fifo-enable`：boolean。
  - `push-pull-recovery`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT ite_it51xxx_i2c`，追踪初始化返回值和首次事务。
- [i2c_ite_it51xxx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/i2c/i2c_ite_it51xxx.c)

## 真机首测与复验

选择一个已知良好的对端，在其端口抓取一次具有可识别数据的实际传输。

对端数据、时钟或波特率与请求一致；记录错误码及捕获位置。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
