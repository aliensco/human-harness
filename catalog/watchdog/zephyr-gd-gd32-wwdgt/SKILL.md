---
name: zephyr-gd-gd32-wwdgt
description: "Bring up or diagnose gd,gd32-wwdgt (watchdog) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# gd,gd32-wwdgt

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `gd,gd32-wwdgt`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 gd,gd32-wwdgt.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/watchdog/gd%2Cgd32-wwdgt.yaml)
  继承定义：`base.yaml`、`reset-device.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `resets`：继承类型；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT gd_gd32_wwdgt`，追踪初始化返回值和首次事务。
- [wdt_wwdgt_gd32.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/watchdog/wdt_wwdgt_gd32.c)

## 真机首测与复验

在可重启的台架固件中先按期喂狗，再故意错过一个服务窗口并读取复位原因。

正常周期内稳定运行，超时后复位原因与预期一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
