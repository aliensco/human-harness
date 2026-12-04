---
name: zephyr-x-powers-axp2101-led
description: "Bring up or diagnose x-powers,axp2101-led (led) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# x-powers,axp2101-led

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `x-powers,axp2101-led`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 x-powers,axp2101-led.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/led/x-powers%2Caxp2101-led.yaml)
  - `x-powers,mode`：string；enum=["type-a", "type-b", "by-reg"]。

## 真机首测与复验

在模块限流配置内用低亮度驱动一个通道，再切换到相邻通道。

颜色、顺序及关断状态与通道映射一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
