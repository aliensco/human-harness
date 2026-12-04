---
name: zephyr-nxp-imx-usdhc
description: "Bring up or diagnose nxp,imx-usdhc (sdhc) in Zephyr v4.2.0 using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。"
---

# nxp,imx-usdhc

适用于 Zephyr v4.2.0 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。

## 匹配板级配置

在当前构建的 `zephyr/zephyr.dts` 搜索 `nxp,imx-usdhc`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。

- [核对 nxp,imx-usdhc.yaml](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/dts/bindings/sdhc/nxp%2Cimx-usdhc.yaml)
  继承定义：`sdhc.yaml`、`pinctrl-device.yaml`。
  - `reg`：继承类型；必填。
  - `data-timeout`：int；default=15。
  - `read-watermark`：int；default=128。
  - `write-watermark`：int；default=128。
  - `max-current-330`：int；default=0。
  - `clocks`：继承类型；必填。
  - `pwr-gpios`：phandle-array。
  - `cd-gpios`：phandle-array。
  - `no-1-8-v`：boolean。
  - `detect-dat3`：boolean。
  - `detect-cd`：boolean。

## 检查固件路径

在对应源码定位 `DT_DRV_COMPAT nxp_imx_usdhc`，追踪初始化返回值和首次事务。
- [imx_usdhc.c](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/sdhc/imx_usdhc.c)

## 真机首测与复验

先做只读验证，两次读取已知非敏感区域，记录范围与校验值。

同一区域的长度和校验值稳定，结果与已知镜像或数据一致。

把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。
