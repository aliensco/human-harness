"""Render the checked-in blinded trial into the two static GitHub Pages homepages."""
from collections import Counter
from html import escape
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE.parents[1] / "docs"
GROUPS = ("SDA", "SCL", "power", "address", "healthy")
REPO = "https://github.com/aliensco/human-harness/blob/main/evals/pico_sht31"


def release_scorecard(tr, reference):
    names = [("evidence-result.json", tr("Existing fixed-address firmware", "原固定地址固件")),
             ("managed-release.json", tr("Generated firmware · host C++", "项目生成固件 · C++ 主机执行"))]
    headers = [tr("Firmware", "固件"), tr("Fresh RH", "新读数"), tr("Model diagnosis", "模型判对"),
               tr("Evidence record¹", "证据记录¹"), tr("Operator requests", "请人次数"), tr("Physical visits", "上板次数")]
    rows = []
    for filename, label in names:
        data = json.loads((HERE / filename).read_text(encoding="utf8"))
        assert data["weights"] == reference["weights"]
        assert [c["setup"] for c in data["cases"]] == [c["setup"] for c in reference["cases"]]
        arms = [c["arms"][0] for c in data["cases"]]
        evidence_hits = 0
        for case, arm in zip(data["cases"], arms):
            record = arm["incident"] or {}
            finding = record.get("check")
            if record.get("address_fallbacks"):
                finding = "address"
            elif record.get("status") == "working_on_first_sample":
                finding = "healthy"
            evidence_hits += bool(arm["verified_frame"]) and finding == case["setup"]["family"]
        cells = [label, f"{sum(bool(a['verified_frame']) for a in arms)}/25",
                 f"{sum(a['localized'] for a in arms)}/25", f"{evidence_hits}/25",
                 str(sum(a["operator_requests"] for a in arms)), str(sum(a["hands_on"] for a in arms))]
        rows.append("<tr>" + "".join(f"<td>{s}</td>" for s in cells) + "</tr>")
    note = tr("¹ An accepted serial frame plus a matching recorded change, address fallback, or first-read success. "
              "Model diagnosis is scored separately. Physical trials: 0.",
              "¹ 证据记录按完整串口帧及相关的接线变更、地址回退或首次读取成功评分。模型自己的判断单独计分。真机试验 0 次。")
    return ('<div class="score-scroll" tabindex="0"><table><caption>'+tr("Current release · 25 simulated installations",
            "当前版本 · 25 组模拟布置")+'</caption><thead><tr>'+''.join(f'<th scope="col">{h}</th>'  for h in headers)+
            "</tr></thead><tbody>"+''.join(rows)+'</tbody></table></div><p class="score-note">'+note+
            f' <a href="{REPO}/RECOVERY.md">'+tr("Comparison and traces", "对照报告和原始记录")+'</a></p>')


def render(data, zh):
    def tr(en, cn):
        return cn if zh else en

    labels = dict(zip(GROUPS, [tr("SDA wiring", "SDA 接线"), tr("SCL wiring", "SCL 接线"),
                              tr("Sensor power", "传感器供电"), tr("Driver address", "驱动地址"),
                              tr("Healthy control", "正常对照")]))
    cases = data["cases"]
    assert Counter(c["setup"]["family"] for c in cases) == {group: 5 for group in GROUPS}
    assert all(sorted(a["arm"] for a in c["arms"]) == ["direct", "harness"] for c in cases)
    names = [tr("Direct model", "直接调用"), "Human Harness"]
    def metrics(arms):
        return (sum(a["localized"] for a in arms), sum(a["hands_on"] for a in arms),
                sum(a["verified_frame"] is not None for a in arms))

    rows, details = [], []
    for group in (*GROUPS, "all"):
        subset = [c for c in cases if group == "all" or c["setup"]["family"] == group]
        n = len(subset)
        row = []
        for key in ("direct", "harness"):
            arms = [a for c in subset for a in c["arms"] if a["arm"] == key]
            diagnosed, visits, recovered = metrics(arms)
            row.extend([f"{diagnosed}/{n}", f"{visits/n:.1f}", f"{recovered}/{n}"])
        label = labels.get(group, tr("All setups", "全部布置"))
        rows.append('<tr><th scope="row">' + label + '</th>' + ''.join(f"<td>{v}</td>" for v in row) + '</tr>')
        if group == "all":
            continue
        case_rows = []
        for c in subset:
            setup = c["setup"]
            configured = setup["configured"]
            if setup["wire"]:
                actual = setup["as_found"]
                if zh:
                    actual = {"open at Pico": "主板端断开", "open at sensor": "传感器端断开",
                              "isolated breadboard rail": "面包板电源轨未接通"}.get(actual, actual)
                condition = f'{setup["wire"]} · {actual}'
            elif group == "address":
                sensor = "0x45" if configured == "0x44" else "0x44"
                condition = tr(f"Driver {configured} / sensor {sensor}", f"驱动 {configured} / 器件 {sensor}")
            else:
                condition = tr(f"Matched at {configured}", f"地址匹配 {configured}")
            for a in sorted(c["arms"], key=lambda a: a["arm"]):
                diagnosis = {"unknown": tr("Unknown", "未知"), **labels}[a["diagnosis"]]
                outcome = tr("confirmed", "判定正确") if a["localized"] else tr("unconfirmed", "未判对")
                raw = a["verified_frame"]
                reading = raw.split(" RH ")[1].splitlines()[0] + " %RH" if raw else tr("None", "无")
                cells = [f'{c["id"]:02d} · {condition}', names[a["arm"] == "harness"],
                         f"{diagnosis} · {outcome}", str(a["operator_requests"]), str(a["hands_on"]), reading]
                case_rows.append('<tr>' + ''.join(f'<td>{escape(v)}</td>' for v in cells) + '</tr>')
        heads = [tr("Trial / setup", "编号 / 布置"), tr("Arm", "组别"), tr("Diagnosis", "最终判断"),
                 tr("Requests", "请人次数"), tr("Visits", "上板次数"), tr("Fresh RH", "新湿度")]
        details.append(f'<details><summary>{label} · {n} {tr("setups", "种布置")}</summary><div class="score-scroll" tabindex="0"><table><thead><tr>'
                       + ''.join(f'<th scope="col">{h}</th>' for h in heads)
                       + '</tr></thead><tbody>' + ''.join(case_rows) + '</tbody></table></div></details>')
    harness_trials = [a for c in cases for a in c["arms"] if a["arm"] == "harness"]
    read_without_diagnosis = sum(bool(a["verified_frame"]) and not a["localized"] for a in harness_trials)
    finding = tr(f"In {read_without_diagnosis} Harness runs the sensor produced a valid humidity frame, yet the model failed to identify the original fault.",
                 f"有 {read_without_diagnosis} 次 Harness 运行取得了有效湿度帧，模型却没能判对最初的故障。")
    columns = [tr("Diagnosed", "定位正确"), tr("Visits¹", "上板¹"), tr("Fresh RH", "新读数")] * 2
    title = tr("When the sensor goes quiet", "传感器没回应，谁能查出原因？")
    intro = tr("25 blinded Pico + SHT31 setups. The same Qwen2.5-1.5B-Instruct model worked through each setup twice, once directly and once with Human Harness.",
               "25 组 Pico + SHT31 盲测布置。每组都由同一份 Qwen2.5-1.5B-Instruct 权重分别通过直接调用和 Human Harness 排查。")
    note = tr("¹ Mean physical visits per setup, including failures. Diagnosed and fresh RH are counts out of five per row. A healthy diagnosis requires a fresh sample. All readings are simulated; physical trials: 0. Address trials use an existing fixed-address sketch. The supplied sketch probes both addresses.",
              "¹ 上板次数为每组布置的平均值，包含失败案例。定位和新读数按例计数；正常对照须读到新湿度并判定正常才算判对。全部读数来自模拟，真机试验为 0 次。地址案例使用固定地址的既有固件，项目自带的示例固件会探测两个地址。")
    return (f'<section class="benchmark wrap" id="benchmark"><div class="bench-heading"><h2>{title}</h2><p>{intro}</p></div>'
            + release_scorecard(tr, data) + f'<div class="score-scroll" tabindex="0"><table class="score-main"><caption>{tr("Historical baseline · before address reconciliation", "历史基线 · 地址核对升级前")}</caption>'
            f'<thead><tr><th rowspan="2" scope="col">{tr("Condition", "布置")}</th><th colspan="3" scope="colgroup">{names[0]}</th>'
            f'<th colspan="3" scope="colgroup">{names[1]}</th></tr><tr>' + ''.join(f'<th scope="col">{s}</th>' for s in columns)
            + '</tr></thead><tbody>' + ''.join(rows) + f'</tbody></table></div><p>{finding}</p><p class="score-note">{note}</p>'
            + f'<h3>{tr("Inspect each setup", "逐例查看")}</h3>' + ''.join(details)
            + f'<p class="score-links"><a href="{REPO}/SUITE.md">{tr("Protocol & reproduction", "协议与复现")}</a>'
            + f' · <a href="{REPO}/EXTERNAL.md">{tr("External comparison", "外部项目对照")}</a> · <a href="{REPO}/suite-result.json">{tr("Raw model traces", "原始模型记录")}</a></p></section>')


def main():
    data = json.loads((HERE / "suite-result.json").read_text(encoding="utf8"))
    for zh, path in [(False, DOCS / "index.html"), (True, DOCS / "zh/index.html")]:
        html = path.read_text(encoding="utf8")
        start = '<!-- paired benchmark -->'
        end = '<!-- end paired benchmark -->'
        old = html.partition(start)
        section = start + render(data, zh) + end
        if old[1]:
            html = old[0] + section + old[2].split(end, 1)[1]
        else:
            anchor = '<section class="workflow wrap">'
            assert html.count(anchor) == 1
            html = html.replace(anchor, section + anchor)
        path.write_text(html, encoding="utf8")


if __name__ == "__main__":
    main()
