"""Generate the Human Harness device skills from a Zephyr v4.2.0 source tarball."""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import tarfile
from urllib.parse import quote

import yaml

VERSION = "v4.2.0"
ARCHIVE_SHA256 = "f04537bb71c83323f7a7b6a7f7bd97ed4e4679f76e64433e1cd12de0205d6a19"
UPSTREAM = "https://github.com/zephyrproject-rtos/zephyr/blob/" + VERSION + "/"
# Each pair is a bench action followed by its acceptance criterion.
CHECKS = {
    "sensor": ("采集带时间戳和单位的原始样本，再施加一个可重复的温和输入变化。", "读数响应方向与输入相符，恢复基准后能再次获得新样本。"),
    "display auxdisplay": ("显示四角标记、黑白区域及设备支持的色块，记录方向与像素格式。", "四角完整、方向正确，刷新后测试图案仍一致。"),
    "adc": ("在该输入的额定范围内接入已知参考电压，同时用万用表实测输入。", "记录原始码、参考电压、增益及换算误差，误差满足项目要求。"),
    "dac": ("断开负载，按手册选取两个允许的输出码，分别测量输出电压。", "输出随码值按预期变化，实测值满足项目容差。"),
    "gpio input": ("核对引脚复用、上下拉与有效电平，触发两种已知输入状态并采集边沿。", "静止电平和两次状态变化与引脚定义一致。"),
    "led led_strip": ("在模块限流配置内用低亮度驱动一个通道，再切换到相邻通道。", "颜色、顺序及关断状态与通道映射一致。"),
    "pwm": ("先断开执行器，用逻辑分析仪测一个已知周期的低占空比输出。", "实测频率、极性和脉宽与配置一致。"),
    "stepper": ("在厂家允许的低速与限流配置下，空载请求少量步进并标记起点。", "实际方向与步数一致，反向同样步数后回到起点。"),
    "i2c i3c spi serial i2s": ("选择一个已知良好的对端，在其端口抓取一次具有可识别数据的实际传输。", "对端数据、时钟或波特率与请求一致；记录错误码及捕获位置。"),
    "rtc counter timer": ("用独立计时基准记录两次读数与间隔，并触发一次已知延时事件。", "时间增量及事件偏差满足项目容差，重跑后结果可复现。"),
    "flash_controller mtd sdhc": ("先做只读验证，两次读取已知非敏感区域，记录范围与校验值。", "同一区域的长度和校验值稳定，结果与已知镜像或数据一致。"),
    "charger fuel-gauge regulator power": ("核对器件额定值与板上电源路径，先读取状态，再在已知工作条件下独立测量相应电源轨。", "实测电压或电流与设定工作状态相符；记录负载条件和仪表读数。"),
    "watchdog": ("在可重启的台架固件中先按期喂狗，再故意错过一个服务窗口并读取复位原因。", "正常周期内稳定运行，超时后复位原因与预期一致。"),
    "audio": ("在允许的输入幅度或低输出音量下传输已知频率样本，检查采样率与通道顺序。", "测得频率、声道和样本长度与测试信号一致。"),
    "pinctrl": ("在原理图上锁定一个无冲突的测试引脚，启用对应外设并观测预期信号。", "信号出现在选定引脚，极性与复用功能均符合配置。"),
    "clock": ("核对时钟源及分频链，在可观测的下游计时器或时钟输出上测量频率。", "观测到的下游频率与时钟树推导值在项目容差内一致。"),
}
CHECK = {name: pair for names, pair in CHECKS.items() for name in names.split()}


def clean(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def read_archive(archive):
    digest = hashlib.sha256()
    with archive.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    if digest.hexdigest() != ARCHIVE_SHA256:
        raise ValueError("Archive checksum differs from the indexed Zephyr release.")
    bindings, drivers = {}, defaultdict(list)
    sensor_sources = defaultdict(list)
    with tarfile.open(archive, "r:gz") as tar:
        for member in tar:
            if not member.isfile():
                continue
            root, _, path = member.name.partition("/")
            if root != "zephyr-4.2.0":
                raise ValueError("Expected Zephyr v4.2.0")
            if path.startswith("dts/bindings/") and path.endswith(".yaml"):
                bindings[path] = tar.extractfile(member).read().decode()
            elif path.startswith("drivers/") and path.endswith((".c", ".h")):
                code = tar.extractfile(member).read().decode(errors="replace")
                if path.startswith("drivers/sensor/") and path.endswith(".c"):
                    sensor_sources[path.rsplit("/", 1)[0]].append((path, code))
                for token in re.findall(r"^\s*#\s*define\s+DT_DRV_COMPAT\s+(\w+)", code, re.M):
                    drivers[token].append((path, code))
    return bindings, drivers, sensor_sources


def build(archive, out):
    raw, drivers, sensor_sources = read_archive(archive)
    devices = defaultdict(list)
    for path, source in sorted(raw.items()):
        category = path.split("/")[2]
        if category not in CHECK:
            continue
        node = yaml.safe_load(source) or {}
        name = node.get("compatible", "")
        if "," not in name or "qemu" in name or name.startswith(("zephyr,", "vnd,", "test,", "native,", "nodelabel,")):
            continue
        devices[name].append((category, path, node))

    groups, slugs = defaultdict(list), set()
    for name, variants in sorted(devices.items()):
        category = variants[0][0]
        slug = "zephyr-" + clean(name)
        if len(slug) > 64 or slug in slugs:
            slug = slug[:55].rstrip("-") + "-" + hashlib.sha256(name.encode()).hexdigest()[:8]
        assert slug not in slugs
        slugs.add(slug)
        token = re.sub(r"[^a-zA-Z0-9_]", "_", name).lower()
        lines = ["---", f"name: {slug}", "description: " + json.dumps(
            f"Bring up or diagnose {name} ({category}) in Zephyr {VERSION} using its binding, firmware configuration and bench evidence. 用于此 compatible 的板级联调。", ensure_ascii=False),
            "---", "", f"# {name}", "", f"适用于 Zephyr {VERSION} 项目；先从 BOM、芯片丝印或板卡文档确认器件。保存板卡版本、固件版本、接线与用户验收条件。",
            "", "## 匹配板级配置", "", f"在当前构建的 `zephyr/zephyr.dts` 搜索 `{name}`，核对实际实例、父节点及启用状态。若存在不同总线版本，按电路连接选择对应定义。"]
        for _, path, node in variants:
            includes = node.get("include", [])
            if not isinstance(includes, list):
                includes = [includes]
            bases = [x if isinstance(x,str) else x["name"] for x in includes]
            lines += ["", f"- [核对 {Path(path).name}]({UPSTREAM}{quote(path)})"]
            if bases:
                lines.append("  继承定义：" + "、".join(f"`{x}`" for x in bases) + "。")
            for field, spec in (node.get("properties") or {}).items():
                if not isinstance(spec, dict):
                    continue
                attrs = [str(spec.get("type", "继承类型"))]
                if spec.get("required"):
                    attrs.append("必填")
                for key in ("const", "default", "enum"):
                    if key in spec:
                        attrs.append(f"{key}={json.dumps(spec[key], ensure_ascii=False)}")
                lines.append(f"  - `{field}`：{'；'.join(attrs)}。")
        matches = sorted(drivers.get(token, []))
        if matches:
            lines += ["", "## 检查固件路径", "", f"在对应源码定位 `DT_DRV_COMPAT {token}`，追踪初始化返回值和首次事务。"]
            for path, _ in matches:
                lines.append(f"- [{Path(path).name}]({UPSTREAM}{quote(path)})")
            related = dict(matches)
            if category == "sensor":
                for path, _ in matches:
                    if path.endswith(".h"):
                        related.update(sensor_sources.get(path.rsplit("/", 1)[0], []))
            channel_code = {p: c for p,c in related.items() if "SENSOR_CHAN_" in c}
            symbols = sorted(set(re.findall(r"\bSENSOR_CHAN_[A-Z0-9_]+\b", "\n".join(channel_code.values()))) - {"SENSOR_CHAN_ALL"})
            if symbols:
                lines.append("驱动目录源码出现的通道标识：" + "、".join(f"`{c}`" for c in symbols) + "。选择与实际型号和配置相符的一项进行首测。")
                for path in sorted(channel_code.keys() - dict(matches).keys()):
                    lines.append(f"- [通道实现 {Path(path).name}]({UPSTREAM}{quote(path)})")
        action, verify = CHECK[category]
        lines += ["", "## 真机首测与复验", "", action, "", verify,
                  "", "把测点、单位、返回码和实测结果写入当前会话。改变一个相关变量，再重复同一验收动作；若未达到目标，保留原始观察和待查项。"]
        dest = out / category / slug
        dest.mkdir(parents=True, exist_ok=True)
        (dest / "SKILL.md").write_text("\n".join(lines)+"\n", encoding="utf8")
        groups[category].append((name, slug))
    for cat, entries in groups.items():
        (out/cat/"README.md").write_text(f"# {cat} · {len(entries)} skills\n\n" +
            "\n".join(f"- [{name}]({slug}/SKILL.md)" for name, slug in entries)+"\n", encoding="utf8")
    total = sum(map(len, groups.values()))
    (out/"README.md").write_text(f"# Hardware skills catalog\n\n{total:,} device-compatible skills across {len(groups)} categories, indexed from the [Zephyr {VERSION} source tree](https://github.com/zephyrproject-rtos/zephyr/tree/{VERSION}/dts/bindings). Each folder is one installable Agent Skill. Multiple bus variants of one compatible share a folder. Counts include external components and on-chip controllers. Bench checks are proposed procedures; physical validation depends on the board.\n\n"
        "安装 Human Harness 后即可离线使用整个器件库。[打开硬件目录](https://aliensco.github.io/human-harness/zh/#hardware)，将主板、控制器与外设组合成一个项目，并把组合导入会话。单独的器件文件夹也可供阅读。\n\n"
        + "\n".join(f"- [{cat}](./{cat}/README.md) · {len(groups[cat])}" for cat in sorted(groups))
        + "\n\nRegeneration requires Python and PyYAML. Download the [versioned source archive](https://codeload.github.com/zephyrproject-rtos/zephyr/tar.gz/refs/tags/v4.2.0), then run `python tools/build_hardware_catalog.py ARCHIVE --out EMPTY_DIRECTORY`. The generator extracts compatible identifiers, file references, directly declared properties and driver symbols. Refer to the linked binding for inherited constraints and to the board and component manuals for electrical ratings. Upstream source licensing is documented [here](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/LICENSE).\n",encoding="utf8")
    print(total, "skills;",len(groups),"categories", "sensor:",len(groups["sensor"]))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("archive", type=Path)
    cli.add_argument("--out", required=True, type=Path)
    args = cli.parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        cli.error("Generate into an empty directory.")
    build(args.archive, args.out)
