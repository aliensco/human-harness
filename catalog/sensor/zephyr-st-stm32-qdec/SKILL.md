---
name: zephyr-st-stm32-qdec
description: "Bring up or diagnose st,stm32-qdec (sensor) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# st,stm32-qdec

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `st,stm32-qdec`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 st,stm32-qdec.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sensor/st%2Cstm32-qdec.yaml)
  继承定义：`base.yaml`、`pinctrl-device.yaml`、`sensor-device.yaml`。
  - `pinctrl-0`：继承类型；必填。
  - `pinctrl-names`：继承类型；必填。
  - `st,encoder-mode`：int；default=1；enum=[1, 2, 3, 65538, 65539, 65540, 65541, 65542, 65543]。
  - `st,input-polarity-inverted`：boolean。
  - `st,input-filter-level`：int；default=0；enum=[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]。
  - `st,counts-per-revolution`：int；必填。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT st_stm32_qdec`，追踪初始化返回值和首次事务。
- [qdec_stm32.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sensor/st/qdec_stm32/qdec_stm32.c)
驱动目录源码出现的通道标识：`SENSOR_CHAN_ROTATION`。选择与实际型号和配置相符的一项进行首测。

## 真机首测与复验

采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。

读数响应方向与输入相符，恢复基准后能再次获得新样本。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
