---
name: zephyr-microchip-mcp356xr
description: "Bring up or diagnose microchip,mcp356xr (adc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# microchip,mcp356xr

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `microchip,mcp356xr`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 microchip,mcp356xr.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/adc/microchip%2Cmcp356xr.yaml)
  继承定义：`adc-controller.yaml`、`spi-device.yaml`。
  - `#io-channel-cells`：继承类型；const=1。
  - `address`：int；必填；enum=[0, 1, 2, 3, 4]。
  - `analog-clock-prescaler`：int；必填；enum=[0, 1, 2, 3]。
  - `boost-current-bias`：int；必填；enum=[0, 1, 2, 3]。
  - `vref-settle-time-ms`：int。
  - `irq-gpios`：phandle-array。
  - `irq-pin-drive-open-drain`：boolean。
  - `enable-adc-offset-cancellation`：boolean。
  - `enable-internal-vref-offset-cancellation`：boolean。
  - `use-internal-clock`：boolean。
  - `enable-analog-clock-output`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT microchip_mcp356xr`，追踪初始化返回值和首次事务。
- [adc_mcp356xr.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/adc/adc_mcp356xr.c)

## 真机首测与复验

在该输入的额定范围内接入已知参考电压，同时用万用表实测输入。

记录原始码、参考电压、增益及换算误差，误差满足项目要求。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
