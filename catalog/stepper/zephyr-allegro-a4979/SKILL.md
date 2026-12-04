---
name: zephyr-allegro-a4979
description: "Bring up or diagnose allegro,a4979 (stepper) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# allegro,a4979

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `allegro,a4979`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 allegro,a4979.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/stepper/allegro/allegro%2Ca4979.yaml)
  继承定义：`stepper-controller.yaml`。
  - `m0-gpios`：phandle-array；必填。
  - `m1-gpios`：phandle-array；必填。
  - `reset-gpios`：phandle-array；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT allegro_a4979`，追踪初始化返回值和首次事务。
- [a4979.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/stepper/allegro/a4979.c)

## 真机首测与复验

在厂家允许的低速与限流配置下，空载请求少量步进并标记起点。

实际方向与步数一致，反向同样步数后回到起点。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
