---
name: zephyr-jedec-spi-nor
description: "Bring up or diagnose jedec,spi-nor (mtd) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# jedec,spi-nor

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `jedec,spi-nor`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 jedec,spi-nor.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/mtd/jedec%2Cspi-nor.yaml)
  继承定义：`spi-device.yaml`、`jedec,spi-nor-common.yaml`。
  - `wp-gpios`：phandle-array。
  - `hold-gpios`：phandle-array。
  - `reset-gpios`：phandle-array。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT jedec_spi_nor`，追踪初始化返回值和首次事务。
- [spi_nor.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/flash/spi_nor.c)

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
