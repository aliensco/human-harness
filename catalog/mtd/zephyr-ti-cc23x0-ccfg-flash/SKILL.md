---
name: zephyr-ti-cc23x0-ccfg-flash
description: "Bring up or diagnose ti,cc23x0-ccfg-flash (mtd) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# ti,cc23x0-ccfg-flash

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `ti,cc23x0-ccfg-flash`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 ti,cc23x0-ccfg-flash.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/mtd/ti%2Ccc23x0-ccfg-flash.yaml)
  继承定义：`soc-nv-flash.yaml`。
  - `ti,bldr-vtor-flash`：int；default=0。
  - `ti,serial-io-cfg-index`：int；default=0。
  - `ti,pin-trigger`：boolean。
  - `ti,pin-trigger-dio`：int；default=0。
  - `ti,pin-trigger-level-hi`：boolean。
  - `ti,debug-port`：boolean。
  - `ti,energy-trace`：boolean。
  - `ti,flash-verify`：boolean。
  - `ti,flash-program`：boolean。
  - `ti,chip-erase`：boolean。
  - `ti,ret-to-factory`：boolean。
  - `ti,wr-er-prot-sect0-31`：int；default=4294967295。
  - `ti,wr-er-prot-sect32-255`：int；default=4294967295。
  - `ti,wr-er-prot-ccfg-sect`：int；default=0。
  - `ti,wr-er-prot-fcfg-sect`：int；default=0。
  - `ti,wr-er-prot-engr-sect`：int；default=0。
  - `ti,chip-er-retain-sect0-31`：int；default=0。
  - `ti,chip-er-retain-sect32-255`：int；default=0。

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
