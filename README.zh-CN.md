<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <img src="docs/assets/human-harness-logo.png" width="112" alt="Human Harness 项目标识">
</p>

<h1 align="center">Human Harness</h1>

<h3 align="center">打通软件和硬件 AGI 的最后一公里</h3>

<p align="center">
  和 AI 一起做硬件。从一句愿望开始，把器件、接线、固件、3D 打印和 CNC 文件放进同一个项目。
  支持接入自己的模型 API，并把每次台架测量和复测记录下来。
</p>

<p align="center">
  <a href="https://github.com/aliensco/human-harness/releases/download/v0.1.0/Human-Harness-0.1.0-Windows-x64.zip"><img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E6%A1%8C%E9%9D%A2%E7%89%88-Windows%20x64%20%C2%B7%20ZIP-1C6B4A?style=for-the-badge" alt="下载桌面版 · Windows x64 ZIP"></a>
  <br>下载后解压整个文件夹，再双击 <code>Human Harness.exe</code>。
</p>

<p align="center">
  <a href="desktop/README.md"><img alt="Windows 桌面端" src="https://img.shields.io/badge/Desktop-Windows-27614A?style=for-the-badge"></a>
  <a href="API.md"><img alt="支持自部署模型 API" src="https://img.shields.io/badge/Model_API-Self--hosted-295167?style=for-the-badge"></a>
  <a href="catalog/README.md"><img alt="1,590 份器件指南" src="https://img.shields.io/badge/Device_library-1%2C590_guides-37664E?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/License-MIT-464D49?style=for-the-badge"></a>
</p>

<p align="center">
  <strong><a href="https://aliensco.github.io/human-harness/zh/">项目网站</a></strong> ·
  <strong><a href="https://aliensco.github.io/human-harness/zh/#bench">模拟工作台</a></strong> ·
  <strong><a href="desktop/README.md">桌面端安装</a></strong> ·
  <strong><a href="evals/pico_sht31/RECOVERY.md">评测结果</a></strong>
</p>

## 快速开始

在仓库根目录运行：

```sh
npm ci
npm run desktop
```

填入温湿度站示例，核对 Pico 和 SHT31 的接线、打印外壳和 CNC 安装面板。确认尺寸后，导出一个包含 Arduino 草稿、STL、SVG 和开工说明的文件夹。在「Chat · 自有 API」里填入兼容 OpenAI 的 API 地址和模型名，聊完可以把回复填进项目愿望。[桌面端与打包说明](desktop/README.md)

## 在台架上调试

人在台架上确认引脚、测量电压或调整接线。Agent 可以调用本地 Runner 编译、烧录和读取串口。人工回报后，Runner 复测并把修复记录关联到新的传感器数据。[本地 Runner](AGENT.md) · [模型 API 与部署](API.md)

项目内置 1,590 份离线器件指南。现有固件规划覆盖 Pico 和 ESP32-DevKitC V4，以及 BME280、SHT31 和 BH1750 的相关测量任务。[器件目录](catalog/README.md) · [接线与组合流程](hardware-debug/references/assembly.md)

## 查看评测

Pico + SHT31 的对照评测按故障定位、人工动手次数和新读数分别计分。本仓库公开了模拟案例、对照结果及原始记录。[评测方法和逐例证据](evals/pico_sht31/RECOVERY.md)

## 贡献

提交硬件案例时，请附上板卡版本、失败项、原始测量、实际改动和复测记录。[贡献说明](CONTRIBUTING.md) · [MIT 许可证](LICENSE)
