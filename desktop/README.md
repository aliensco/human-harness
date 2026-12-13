# Human Harness for Windows

## [↓ 下载桌面版 / Download for Windows x64](https://github.com/aliensco/human-harness/releases/download/v0.1.3/Human-Harness-0.1.3-Windows-x64.zip)

**v0.1.3 · Portable ZIP · 159 MB** · [GitHub Releases](https://github.com/aliensco/human-harness/releases)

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

Expand **连接自己的 API** in the left-hand chat panel. Enter the server's OpenAI-compatible base URL (for example, `http://127.0.0.1:8000/v1` for a local service or `https://your-domain.example/v1` for a remote deployment), the provider's model ID, and an API key if required. Apply the settings and send a message. An actionable reply automatically updates the relevant project module. Unchanged modules keep their confirmations. The project preview keeps a local history of each applied chat edit, including before/after values. Undo or redo a selected round. Later edits to the same field and later confirmations are protected. Wiring revisions and changes to a part’s shape replay together. With no API connection, **本地生成方案** sends the typed brief directly to the built-in planner.

The desktop process sends non-streaming POST requests to `/chat/completions` under the configured base. Address and model preferences survive a restart. The key and chat transcript are held in memory. The API server is operated separately.
