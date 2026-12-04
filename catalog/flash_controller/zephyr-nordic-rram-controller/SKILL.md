---
name: zephyr-nordic-rram-controller
description: "Bring up or diagnose nordic,rram-controller (flash_controller) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nordic,rram-controller

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nordic,rram-controller`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nordic,rram-controller.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/flash_controller/nordic%2Crram-controller.yaml)
  继承定义：`base.yaml`。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nordic_rram_controller`，追踪初始化返回值和首次事务。
- [soc_flash_nrf_rram.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/flash/soc_flash_nrf_rram.c)

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
