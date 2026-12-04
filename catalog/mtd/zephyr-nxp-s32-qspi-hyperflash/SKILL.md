---
name: zephyr-nxp-s32-qspi-hyperflash
description: "Bring up or diagnose nxp,s32-qspi-hyperflash (mtd) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,s32-qspi-hyperflash

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,s32-qspi-hyperflash`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,s32-qspi-hyperflash.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/mtd/nxp%2Cs32-qspi-hyperflash.yaml)
  继承定义：`nxp,s32-qspi-device.yaml`。
  - `device-id-word-addr`：int；必填。
  - `rwds-low-dual-error`：boolean。
  - `secure-region-locked`：boolean。
  - `vcc-mv`：int；必填；enum=[1800, 3000]。
  - `drive-strength-ohm`：int；必填；enum=[12, 14, 16, 20, 24, 27, 34, 40, 45, 68, 71, 117]。
  - `read-latency-cycles`：int；必填；enum=[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]。
  - `support-only-uniform-sectors`：boolean。
  - `ppw-sectors-addr-mapping`：string；必填；enum=["LOW", "HIGH"]。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_s32_qspi_hyperflash`，追踪初始化返回值和首次事务。
- [flash_nxp_s32_qspi_hyperflash.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/flash/flash_nxp_s32_qspi_hyperflash.c)

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
