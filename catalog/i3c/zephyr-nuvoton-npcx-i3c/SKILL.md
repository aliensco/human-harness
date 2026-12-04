---
name: zephyr-nuvoton-npcx-i3c
description: "Bring up or diagnose nuvoton,npcx-i3c (i3c) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nuvoton,npcx-i3c

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nuvoton,npcx-i3c`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nuvoton,npcx-i3c.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/i3c/nuvoton%2Cnpcx-i3c.yaml)
  继承定义：`i3c-controller.yaml`、`pinctrl-device.yaml`、`reset-device.yaml`。
  - `reg`：继承类型；必填。
  - `interrupts`：继承类型；必填。
  - `resets`：继承类型；必填。
  - `i3c-od-scl-hz`：int。
  - `instance-id`：int；必填。
  - `secondary`：boolean。
  - `static-address`：int。
  - `tgt-pid`：array。
  - `bcr`：int；必填。
  - `dcr`：int。
  - `maximum-write`：int；default=4095。
  - `maximum-read`：int；default=4095。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nuvoton_npcx_i3c`，追踪初始化返回值和首次事务。
- [i3c_npcx.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/i3c/i3c_npcx.c)

## 真机首测与复验

选择一个已知良好的对端，在其端口抓取一次具有可识别数据的实际传输。

对端数据、时钟或波特率与请求一致；记录错误码及捕获位置。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
