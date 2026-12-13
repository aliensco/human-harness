# Human Harness Windows desktop preview

The desktop workbench accepts a single brief for electronics and fabrication. Try the balcony temperature and humidity station preset to plan a Pico + SHT31 assembly, a printed enclosure, and a CNC mounting panel. Review the pin map, edit each part independently, and check the applicable preparation items. The export creates a new folder containing the Arduino sketch, assembly and runner input, STL and SVG as applicable, and a START.md with instructions. The desktop window stores its draft in its local application profile.

The electronics planner supports ambient temperature, humidity, air pressure, and light. Fabrication interprets explicit 3D-print and CNC instructions and creates one parametric part per process. Confirm fit yourself. The workbench can check pasted serial frames after flashing and exports the project input for the existing bench runner.

## Development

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

Open **Chat · 自有 API** and expand **连接自己的 API**. Enter the server's OpenAI-compatible base URL (for example, `http://127.0.0.1:8000/v1` for a local service or `https://your-domain.example/v1` for a remote deployment), the provider's model ID, and an API key if required. Apply the settings and send a message. Select **填入项目愿望** on a reply to review it in the project brief before generating a plan.

The desktop process sends non-streaming POST requests to `/chat/completions` under the configured base. Address and model preferences survive a restart. The key and chat transcript are held in memory. The API server is operated separately.
