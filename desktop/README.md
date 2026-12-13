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
