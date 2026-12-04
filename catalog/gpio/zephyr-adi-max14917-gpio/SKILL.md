---
name: zephyr-adi-max14917-gpio
description: "Bring up or diagnose adi,max14917-gpio (gpio) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# adi,max14917-gpio

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `adi,max14917-gpio`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 adi,max14917-gpio.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/gpio/adi%2Cmax14917-gpio.yaml)
  继承定义：`gpio-controller.yaml`、`spi-device.yaml`。
  - `#gpio-cells`：继承类型；const=2。
  - `ngpios`：int；必填；const=8。
  - `vddok-gpios`：phandle-array。
  - `ready-gpios`：phandle-array。
  - `comerr-gpios`：phandle-array。
  - `fault-gpios`：phandle-array。
  - `en-gpios`：phandle-array。
  - `sync-gpios`：phandle-array。
  - `crcen-gpios`：phandle-array。
  - `crc-en`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT adi_max14917_gpio`，追踪初始化返回值和首次事务。
- [gpio_max14917.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/gpio/gpio_max14917.c)

## 真机首测与复验

核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。

静止电平和两次状态变化与引脚定义一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
