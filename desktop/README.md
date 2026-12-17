# Human Harness for Windows

## [↓ 下载桌面版 / Download for Windows x64](https://github.com/aliensco/human-harness/releases/download/v0.1.16/Human-Harness-0.1.16-Windows-x64.zip)

**v0.1.16 · Portable ZIP · 164 MB** · [GitHub Releases](https://github.com/aliensco/human-harness/releases)

解压整个文件夹，然后双击 `Human Harness.exe`。无需安装 Node.js。

Extract the whole ZIP, then double-click `Human Harness.exe`. Node.js is only required for development from source.

The desktop workbench accepts a single brief for electronics and fabrication. Try the balcony temperature and humidity station preset to plan a Pico + SHT31 assembly, a printed enclosure, and a CNC mounting panel. Review the pin map, edit each part independently, and check the applicable preparation items. The export creates a new folder containing the Arduino sketch, assembly and runner input, STL and SVG as applicable, and a START.md with instructions. The desktop window stores its draft in its local application profile.

The electronics planner supports ambient temperature, humidity, air pressure, and light. Fabrication interprets explicit 3D-print and CNC instructions and creates one parametric part per process. Confirm fit yourself. The workbench can check pasted serial frames after flashing and exports the project input for the existing bench runner.

## Build from source

With Node.js 22.12+ installed, run from the repository root:

```powershell
npm ci
npm run desktop
```

Build the portable Windows directory:

```powershell
npm run desktop:package
```

Run `Human Harness.exe` inside `dist-desktop/workspace/Human Harness-win32-x64` on x64 Windows. Keep the rest of that directory alongside the executable. The development command and packaging require the Electron runtime download on first use.

The exported STL goes to a slicer, and the SVG goes to CAM. This preview covers design and file handoff. Machine setup and job execution take place in the receiving software.

[OpenCode](https://github.com/anomalyco/opencode) and [ctx ade](https://github.com/ctxrs/ade) informed the separation between the desktop workspace and its underlying tools. The desktop shell uses [Electron](https://www.electronjs.org/) and [Electron Packager](https://github.com/electron/packager).

## Bring your own API

Open **模型与 API** in the sidebar or use the selector in the composer. Add a connection for each model. Choose the OpenAI, DeepSeek, Gemini or Claude preset, or enter a custom OpenAI-compatible base URL. Desktop supports HTTPS and local HTTP loopback. Use the exact model ID from your provider.

- **本地规划** uses the offline planner.
- **单模型对话** sends one request to the selected lead.
- **多 Agent 协作** runs electronics and fabrication reviews in parallel. The lead receives both suggestions and returns one answer. Only its project patch can change the preview. A failed specialist stops the round. The same connection can serve multiple roles.

Each selected provider receives the conversation context and current project. Team mode normally costs three requests per message. Addresses, model IDs and assignments are stored locally. Keys stay in memory and must be re-entered after restart. Switching configurations resets chat context and preserves the project. Review applied edits in the sidebar to undo or redo a round.

## Bedside lamp concepts

Choose the bedside lamp prompt or describe a lamp in chat. Local mode provides a parameterized starter. For scene placement, connect a vision-capable lead model and attach one or two JPEG, PNG or WebP photos. Give the tabletop width or another known measurement for scale. Only the primary model receives resized photos on the attachment turn. Codex CLI uses temporary JPEGs. Later turns use the design parameters. Reattach a photo to ask the model to inspect the scene again.

The first frame is the backdrop for a draggable 2D lamp illustration. Use the power button, product view and revision controls to compare designs. Up to 12 sets of design parameters including scene notes are stored locally. Source photos stay in memory in the UI until a new conversation or reload. Export includes the current view (including the room if visible), specifications and a PCB design brief. Board layout, Gerber generation and JLC ordering are separate steps.

## Desktop connections

Open Models & API to check Codex CLI, Claude Code, Ollama and LM Studio. Detection runs only when opening settings or refreshing. The CLI checks use login status, without reading credential files or sending a chat. Claude Code can also be found in the VS Code extension on Windows. Its text requests run in a temporary directory with built-in tools and MCP disabled. Use Codex or a vision API for photos.

Local discovery requests only the model list from 127.0.0.1 ports 11434 and 1234. Start the local server first. For a protected endpoint, use the manual API form. Selecting Use switches to a single model and clears the current conversation. The selected connection can also be assigned a team role. Existing electronic projects can trigger wire design when a model is applied.
