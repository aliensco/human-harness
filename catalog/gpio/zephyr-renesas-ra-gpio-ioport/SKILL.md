---
name: zephyr-renesas-ra-gpio-ioport
description: "Bring up or diagnose renesas,ra-gpio-ioport (gpio) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# renesas,ra-gpio-ioport

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `renesas,ra-gpio-ioport`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 renesas,ra-gpio-ioport.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/gpio/renesas%2Cra-gpio-ioport.yaml)
  继承定义：`gpio-controller.yaml`、`base.yaml`。
  - `reg`：继承类型；必填。
  - `port`：int；必填。
  - `vbatts-pins`：array。
  - `port-irqs`：phandle-array。
  - `port-irq-names`：string-array。
  - `port-irq0-pins`：array。
  - `port-irq1-pins`：array。
  - `port-irq2-pins`：array。
  - `port-irq3-pins`：array。
  - `port-irq4-pins`：array。
  - `port-irq5-pins`：array。
  - `port-irq6-pins`：array。
  - `port-irq7-pins`：array。
  - `port-irq8-pins`：array。
  - `port-irq9-pins`：array。
  - `port-irq10-pins`：array。
  - `port-irq11-pins`：array。
  - `port-irq12-pins`：array。
  - `port-irq13-pins`：array。
  - `port-irq14-pins`：array。
  - `port-irq15-pins`：array。
  - `port-irq16-pins`：array。
  - `port-irq17-pins`：array。
  - `port-irq18-pins`：array。
  - `port-irq19-pins`：array。
  - `port-irq20-pins`：array。
  - `port-irq21-pins`：array。
  - `port-irq22-pins`：array。
  - `port-irq23-pins`：array。
  - `port-irq24-pins`：array。
  - `port-irq25-pins`：array。
  - `port-irq26-pins`：array。
  - `port-irq27-pins`：array。
  - `port-irq28-pins`：array。
  - `port-irq29-pins`：array。
  - `port-irq30-pins`：array。
  - `port-irq31-pins`：array。
  - `#gpio-cells`：继承类型；const=2。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT renesas_ra_gpio_ioport`，追踪初始化返回值和首次事务。
- [gpio_renesas_ra_ioport.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/gpio/gpio_renesas_ra_ioport.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
