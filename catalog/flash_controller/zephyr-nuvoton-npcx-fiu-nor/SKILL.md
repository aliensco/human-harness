---
name: zephyr-nuvoton-npcx-fiu-nor
description: "Bring up or diagnose nuvoton,npcx-fiu-nor (flash_controller) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nuvoton,npcx-fiu-nor

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nuvoton,npcx-fiu-nor`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nuvoton,npcx-fiu-nor.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/flash_controller/nuvoton%2Cnpcx-fiu-nor.yaml)
  继承定义：`flash-controller.yaml`、`pinctrl-device.yaml`、`jedec,spi-nor-common.yaml`。
  - `mapped-addr`：int；必填。
  - `max-timeout`：int；default=10000。
  - `qspi-flags`：int；必填。
  - `rd-mode`：string；default="NPCX_RD_MODE_FAST_DUAL"；enum=["NPCX_RD_MODE_NORMAL", "NPCX_RD_MODE_FAST", "NPCX_RD_MODE_FAST_DUAL"]。
  - `spi-dev-size`：string；enum=["NPCX_SPI_DEV_SIZE_1M", "NPCX_SPI_DEV_SIZE_2M", "NPCX_SPI_DEV_SIZE_4M", "NPCX_SPI_DEV_SIZE_8M", "NPCX_SPI_DEV_SIZE_16M", "NPCX_SPI_DEV_SIZE_32M", "NPCX_SPI_DEV_SIZE_64M", "NPCX_SPI_DEV_SIZE_128M"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nuvoton_npcx_fiu_nor`，追踪初始化返回值和首次事务。
- [flash_npcx_fiu_nor.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/flash/flash_npcx_fiu_nor.c)

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
