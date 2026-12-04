---
name: zephyr-adi-tmc50xx
description: "Bring up or diagnose adi,tmc50xx (stepper) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# adi,tmc50xx

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `adi,tmc50xx`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 adi,tmc50xx.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/stepper/adi/adi%2Ctmc50xx.yaml)
  继承定义：`spi-device.yaml`、`adi,trinamic-gconf.yaml`。
  - `#address-cells`：继承类型；const=1；default=1。
  - `#size-cells`：继承类型；const=0；default=0。
  - `clock-frequency`：int；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT adi_tmc50xx`，追踪初始化返回值和首次事务。
- [tmc50xx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/stepper/adi_tmc/tmc50xx.c)

## 真机首测与复验

在厂家允许的低速与限流配置下，空载请求少量步进并标记起点。

实际方向与步数一致，反向同样步数后回到起点。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
