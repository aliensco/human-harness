<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong> · <a href="guides/zh-TW.md">繁體中文</a> · <a href="guides/ja.md">日本語</a> · <a href="guides/ko.md">한국어</a> · <a href="guides/tr.md">Türkçe</a> · <a href="guides/ru.md">Русский</a> · <a href="guides/vi.md">Tiếng Việt</a> · <a href="guides/th.md">ไทย</a> · <a href="guides/de.md">Deutsch</a> · <a href="guides/es.md">Español</a> · <a href="guides/fr.md">Français</a> · <a href="guides/uk.md">Українська</a> · <a href="guides/pl.md">Polski</a> · <a href="guides/pt-BR.md">Português (Brasil)</a> · <a href="guides/fa.md">فارسی</a> · <a href="guides/ar.md">العربية</a> · <a href="guides/id.md">Bahasa Indonesia</a> · <a href="guides/it.md">Italiano</a> · <a href="guides/el.md">Ελληνικά</a> · <a href="guides/ml.md">മലയാളം</a> · <a href="guides/ur-Latn.md">Roman Urdu</a> · <a href="guides/ro.md">Română</a>
</p>

<p align="center">
  <img src="docs/assets/human-harness-logo.png" width="112" alt="Human Harness 项目标识">
</p>

<h1 align="center">Human Harness</h1>

<h2 align="center"><a href="https://github.com/aliensco/human-harness/releases/download/v0.1.15/Human-Harness-0.1.15-Windows-x64.zip">↓ 下载桌面版 · Windows x64</a></h2>

<p align="center"><strong><a href="https://aliensco.github.io/human-harness/community/">硬件 Vibe 社区</a> · <a href="https://github.com/aliensco/human-harness/discussions">社区论坛</a>　·　<a href="https://github.com/aliensco/human-harness/discussions/new?category=show-and-tell">晒作品</a>　·　<a href="https://github.com/aliensco/human-harness/discussions/new?category=q-a">提问</a>　·　<a href="https://github.com/aliensco/human-harness/discussions/new?category=ideas">许愿</a></strong></p>

<p align="center">便携 ZIP，约 164 MB。解压整个文件夹后，双击 <code>Human Harness.exe</code>。 <a href="https://github.com/aliensco/human-harness/releases">所有版本</a></p>

<h3 align="center">打通软件和硬件 AGI 的最后一公里</h3>

<p align="center">
  和 AI 一起做硬件。从一句愿望开始，把器件、接线、固件、3D 打印和 CNC 文件放进同一个项目。
  支持接入自己的模型 API，并把每次台架测量和复测记录下来。
</p>

<p align="center">
  <a href="API.md"><img alt="支持自部署模型 API" src="https://img.shields.io/badge/Model_API-Self--hosted-295167?style=for-the-badge"></a>
  <a href="catalog/README.md"><img alt="1,590 份器件指南" src="https://img.shields.io/badge/Device_library-1%2C590_guides-37664E?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/License-MIT-464D49?style=for-the-badge"></a>
</p>

<p align="center">
  <strong><a href="https://aliensco.github.io/human-harness/zh/">项目网站</a></strong> ·
  <strong><a href="https://aliensco.github.io/human-harness/zh/#bench">模拟工作台</a></strong> ·
  <strong><a href="desktop/README.md">桌面使用说明</a></strong> ·
  <strong><a href="evals/pico_sht31/RECOVERY.md">评测结果</a></strong>
</p>

## HH-L1 床头灯控制板

<img src="docs/assets/hh-l1.jpg" width="48%" alt="HH-L1 床头灯控制板"><img src="docs/assets/hh-l1.svg" width="44%" alt="HH-L1 PCB">

从床头照片开始，在对话中调整外形、色温和定时。工作台用固定的 HH-L1 电路生成打样文件，并将亮度和定时写入固件。

**<a href="https://github.com/aliensco/human-harness/releases/download/v0.1.15/HH-L1-Gerber.zip">下载裸板打样包</a>　·　<a href="https://github.com/aliensco/human-harness/releases/download/v0.1.15/HH-L1-prototype.zip">完整工程包</a>**

36 × 26 mm 双层样板，尚未实物验证。裸板打样只上传 Gerber ZIP。完整包另含装配图、物料表和固件源码。

### 加入社区

在 [作品区](https://github.com/aliensco/human-harness/discussions/categories/show-and-tell) 分享成品或打样记录，在 [问答区](https://github.com/aliensco/human-harness/discussions/categories/q-a) 贴出板型和实测现象，或在 [创意区](https://github.com/aliensco/human-harness/discussions/categories/ideas) 提出下一个项目。发帖前请移除密钥和私人照片。

## 快速开始

[下载 Windows x64 便携版](https://github.com/aliensco/human-harness/releases/download/v0.1.15/Human-Harness-0.1.15-Windows-x64.zip)，解压后打开 `Human Harness.exe`。

从源码开发时，在仓库根目录运行：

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
