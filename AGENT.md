# Local tool calling · 本机工具调用

The model runs on your chosen provider. The tool runner runs on the computer attached to the board. Tool results, physical requests and operator observations share the same SQLite bench session as the hardware-debug skill. The browser's **Export for local agent** button downloads the goal and inventory as `harness-project.json`.

模型可以在远程服务上运行，实际工具在连接主板的电脑上执行。每次会话绑定一个目标、硬件组合和烧录端口。在网页的选型阶段，可以点击「导出给本机 Agent」。

## Set up the bench · 准备台架

Use Python 3.10+, Node.js 22+, Arduino CLI on PATH, and `python -m pip install pyserial` for live serial capture. Install the board core and drivers for your selected board. The homepage upload step lists the libraries. Get the USB port name with `arduino-cli board list`. Select the port of the board you intend to overwrite. Close other serial monitors before running the agent.

安装 Python、Node.js、Arduino CLI 和 pyserial，并为所选主板安装 Arduino 核心。使用 `arduino-cli board list` 找到目标板对应的串口。选择的端口会写入固件；省略端口即可只做软件测试和编译。

Set `MODEL_BASE_URL`, `MODEL_NAME` and, when needed, `MODEL_API_KEY` on the host. The endpoint must support chat completions with function tools, tool calls and tool-result messages. The provider receives the goal, selected board, tool descriptions, returned diagnostics and the relevant skill material. [Model configuration](API.md)

## Use the bilingual site · 从网页运行

Start the local server in a terminal that already has the model configuration. For example, in PowerShell:

```powershell
$env:HARNESS_AGENT = "1"
$env:HARNESS_BOARD_PORT = "COM7"  # replace with your board; omit for software only
node server.mjs
```

Open the [local English site](http://127.0.0.1:8787/#api) or [本机中文主页](http://127.0.0.1:8787/zh/#api). Enter your goal and inventory. Choose **Test and connect**, then **Start a session** and **Run model tools**. If the model asks for a physical check, use **Report and retest** to pass the observation into the next cycle. Refresh session restores the current state after navigating away in the same tab.

打开本机主页，填入目标与器件，点击「连接 API → 测试并连接」。在「本机工具执行」区域确认目标端口，新建会话，点击「运行模型工具」。出现人工动作时，按引脚说明检查，点击「回报并复测」继续同一会话。重新启动已运行的服务器后，新的环境配置才生效。

`HARNESS_PROJECT` selects the local project directory for sessions and builds (default: current directory). `HARNESS_PYTHON` selects the Python executable. Browser tool execution requires loopback hosting and the same site origin. GitHub Pages offers project export for use on the bench host.

## Use an agent or terminal · 从终端运行

```sh
python hardware-debug/scripts/agent.py start --goal "measure humidity" --inventory "Pico and SHT31" --port /dev/ttyACM0
python hardware-debug/scripts/agent.py run SESSION
python hardware-debug/scripts/agent.py status SESSION
python hardware-debug/scripts/agent.py report SESSION ACTION "SDA was on GP5. Moved to GP4 and reconnected USB." --resume
```

An observed operator report triggers one fresh serial capture even without `--resume`. A complete frame for the selected board and sensors closes the session. An incomplete or failed capture leaves it active. Two consecutive matching device diagnostics switch the runner to the wiring guide and a specific bench check. Repeated transport or unrecognized frame failures prompt a serial connection check.


Replace SESSION and ACTION with the returned IDs. To use the exported goal and inventory, start with `start --plan-file harness-project.json --port COM7`. Use `--project PATH` **before** the subcommand to use an existing firmware workspace. An external agent can request schemas with `tools SESSION` and dispatch calls with `call SESSION TOOL`; in that mode the caller supplies its own model loop. Use `bench.py --project PATH status SESSION` for the full evidence history.

## Loop behavior · 闭环规则

| When | Tools and outcome |
| --- | --- |
| Session opens | Test the expected serial frame on the host, then compile the selected sketch and capture compiler diagnostics. |
| Driver header missing | Install the libraries used by this plan and compile again. Other build errors retain their compiler output. |
| Compilation succeeds | Check the build artifact fingerprint, upload it to the selected port and capture serial at 115200 baud. |
| Firmware reports a device fault | Read the installed skill, matching sensor guide and pin map. Request one physical check and wait for an operator report. |
| Human reports back | Read the same board again. A complete fresh serial sample covering the required sensors closes the session. |
| Repeated error or budget reached | Return the diagnostic and session ID. The default run budget is eight model turns, with eighteen tool attempts across a session. |

编译通过、烧录成功、人工确认和真机验收分别记录。验收依据是本次串口采集到的完整测量帧。软件错误保留编译日志；固件报告地址无应答、初始化失败或读数错误时，才开放器件指南与人工检查工具。烧录中断且结果未知时，会话保留现场，检查主板后可新建会话再次指定烧录目标。

### Address checks and verified repairs

Generated firmware tries each sensor's preferred I²C address first. A build may override a supported preference, for example with `-DHH_PREFERRED_SHT31=0x45`. A fallback is recorded when the preferred address did not acknowledge, another supported address initialized, and a complete valid sample followed. In-frame `I2C BOUND` and `I2C PREFERRED_MISS` records keep that evidence attached to its own sample. Old samples without metadata remain valid.

On a NO DEVICE diagnostic from existing firmware without a probe record, the runner requests one scanner/driver comparison per sensor before cycling through the wiring checks. Run the project's scanner, confirm device identity and restore the application before reporting. If a change was made, reply with the as-found and corrected endpoints, for example `0x44 -> 0x45` or `GP7 -> GP5`. A normal observation in free text is also accepted. The runner automatically collects a new frame. Its status and the local workbench show the report, its verification frame, and any earlier structured changes. A reported change is evidence of an intervention; identifying the sole cause of an intermittent or compound failure requires further experiments.
