---
name: zephyr-nuvoton-nct38xx-gpio-port
description: "Bring up or diagnose nuvoton,nct38xx-gpio-port (gpio) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nuvoton,nct38xx-gpio-port

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nuvoton,nct38xx-gpio-port`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nuvoton,nct38xx-gpio-port.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/gpio/nuvoton%2Cnct38xx-gpio-port.yaml)
  继承定义：`gpio-controller.yaml`、`base.yaml`。
  - `reg`：继承类型；必填。
  - `pin-mask`：int；必填。
  - `pinmux-mask`：int。
  - `#gpio-cells`：继承类型；const=2。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nuvoton_nct38xx_gpio_port`，追踪初始化返回值和首次事务。
- [gpio_nct38xx_port.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/gpio/gpio_nct38xx_port.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
