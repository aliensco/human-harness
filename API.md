# Run your own Human Harness API · 部署自己的 API

## Run locally · 本机启动

Install Node.js 22 or later. Clone the repository and run these commands in a terminal. The server uses Node's standard library.

安装 Node.js 22 或以上版本，在终端运行：

```sh
git clone https://github.com/aliensco/human-harness.git
cd human-harness
node server.mjs
```

Open [the local English site](http://127.0.0.1:8787/) or [中文主页](http://127.0.0.1:8787/zh/). In **Connect API / 连接 API**, select **Test and connect / 测试并连接**. Return to the planner and submit a goal and inventory. A fresh tab uses the built-in planner until you connect. The token lives in the current page's memory.

本机服务同时提供主页、1,590 份器件索引与规划接口。打开本机主页，点击「连接 API → 测试并连接」，再提交项目目标与手头器件。浏览器中的访问令牌只在本页内存中保存。

## Connect a model · 接入自己的模型

Optional. Set these environment variables in the same shell **before** starting the server. The upstream must expose a compatible `POST /chat/completions` endpoint. The model extracts requested measurements. The harness matches inventory, checks bus bindings and generates the sketch locally. The upstream receives the submitted goal and inventory.

可选。在启动服务的同一终端设置环境变量。服务端把目标及器件描述交给模型识别测量意图，再使用目录与硬件配置生成接线和代码。网页中的令牌字段填写你自己的 Harness 访问令牌；模型密钥放在服务器环境中。

| Variable | Meaning / 用途 |
| --- | --- |
| `MODEL_BASE_URL` | Model service base, including its version prefix, e.g. `https://your-model.example/v1` |
| `MODEL_NAME` | Model ID accepted by your provider / 服务商提供的模型名 |
| `MODEL_API_KEY` | Upstream key, optional for a local model / 上游密钥 |
| `HARNESS_TOKEN` | Your own private service token / 自设的服务访问令牌 |
| `HOST`, `PORT` | Defaults to `127.0.0.1`, `8787` |
| `ALLOWED_ORIGINS` | Comma-separated exact browser origins / 允许访问的网页来源 |

PowerShell example:

```powershell
$env:MODEL_BASE_URL = "https://your-model.example/v1"
$env:MODEL_NAME = "your-model-id"
$env:MODEL_API_KEY = Read-Host -MaskInput "Model key"
node server.mjs
```

For Bash, use `export MODEL_NAME="..."` and the same variable names. When no model is configured the API uses bilingual local matching.

## Deploy on a server · 部署到服务器

Run the same Node command behind your HTTPS reverse proxy or Node hosting service. Start command: `node server.mjs`. Use `HOST=0.0.0.0`, your platform's `PORT`, and a private `HARNESS_TOKEN` stored as a deployment secret. For access from the public project homepage set `ALLOWED_ORIGINS=https://aliensco.github.io`. In **Connect API**, enter the HTTPS service root (without `/v1`) and the Harness token. For shared installations give access only to intended users.

使用 Node 托管平台或服务器的 HTTPS 反向代理，启动命令为 `node server.mjs`。设置 `HOST=0.0.0.0`、平台端口和自设的 `HARNESS_TOKEN`。从公开项目主页连接时设置 `ALLOWED_ORIGINS=https://aliensco.github.io`，在主页填写你的 HTTPS 服务根地址和访问令牌。本机调试可直接打开本机主页，使用同源连接。

## HTTP interface

### Official hardware integrations

The repository's [project MCP configuration](.mcp.json) registers Arduino's hosted Streamable HTTP endpoint with Claude Code. Open the repository in the MCP client, enable the project server and complete Arduino OAuth. An eligible plan or Space is required. For Codex CLI, follow Arduino's client-specific instructions, including its fixed callback port. Cloud tools run in the authenticated MCP client. The local bench runner continues to handle firmware uploads and USB measurements. [Arduino MCP installation](https://docs.arduino.cc/arduino-cloud/developer-tools/mcp-installation/)

The planner returns matching identifiers in `plan.vendorTools`. The bundled NVIDIA skill provides target-side Jetson inspection and is accessible from both homepages and the installed hardware-debug skill. [Official upstream snapshot](https://github.com/NVIDIA/skills/tree/64080b8393eae955fd5deba57e37f2d5f18b33c7/skills/jetson-print-device-info)

For local tool calling, enable the bench runner and open **Local tool runner / 本机工具执行** under Connect API. The same local service exposes `POST /v1/agent/start`, `run`, `status` and `report` under the `/v1/agent/` prefix. [Setup, hardware selection and loop behavior](AGENT.md)

- `GET /v1/health` returns the service version, catalog count and configured model ID.
- `POST /v1/plan` accepts JSON fields `goal` and `inventory`. A successful response includes matched catalog records, missing components, assembly and firmware where a supported pin map and driver exist. Check `plan.ready` before using `sketch`.
- When a token is configured send `Authorization: Bearer <HARNESS_TOKEN>`. A model failure returns HTTP 502. In the homepage disconnect to choose the built-in planner.

```sh
curl http://127.0.0.1:8787/v1/plan -H 'Content-Type: application/json' \
  -d '{"goal":"measure humidity and light","inventory":"Raspberry Pi Pico, SHT31"}'
```
