---
name: zephyr-xlnx-xps-timebase-wdt-1-00-a
description: "Bring up or diagnose xlnx,xps-timebase-wdt-1.00.a (watchdog) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# xlnx,xps-timebase-wdt-1.00.a

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `xlnx,xps-timebase-wdt-1.00.a`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 xlnx,xps-timebase-wdt-1.00.a.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/watchdog/xlnx%2Cxps-timebase-wdt-1.00.a.yaml)
  继承定义：`base.yaml`。
  - `reg`：继承类型；必填。
  - `clocks`：继承类型；必填。
  - `xlnx,wdt-interval`：int；必填。
  - `xlnx,wdt-enable-once`：int；必填；enum=[0, 1]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT xlnx_xps_timebase_wdt_1_00_a`，追踪初始化返回值和首次事务。
- [wdt_xilinx_axi.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/watchdog/wdt_xilinx_axi.c)

## 真机首测与复验

在可重启的台架固件中先按期喂狗，再故意错过一个服务窗口并读取复位原因。

正常周期内稳定运行，超时后复位原因与预期一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
