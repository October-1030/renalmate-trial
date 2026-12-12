import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Download, FileText, Printer, Share2, X } from "lucide-react";
import { localDate } from "./state";
import { upcomingSession } from "./schedule";
import "./visit-report.css";

const categories = [
  ["name", "称呼"],
  ["intake", "饮食和液体"],
  ["vitals", "体重与血压"],
  ["dialysis", "透析"],
  ["symptoms", "症状和备注"],
];
const allSelected = Object.fromEntries(categories.map(([key]) => [key, true]));
const emptyProfile = {};
const emptyRecords = [];
const missing = "未记录";
const label = (str, limit = 45) => {
  const chars = Array.from(
    String(str ?? "")
      .trim()
      .replace(/\s+/g, " "),
  );
  return chars.length > limit
    ? chars.slice(0, limit - 1).join("") + "…"
    : chars.join("");
};
function num(value) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim()))
    return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
const pretty = (value) =>
  Number(value.toFixed(2)).toLocaleString("zh-CN", {
    maximumFractionDigits: 2,
  });
const quantity = (value, unit) =>
  num(value) === null ? missing : pretty(num(value)) + " " + unit;
const stamp = (r) => r.date.slice(5) + (r.time ? " " + label(r.time, 5) : "");
const dayCount = (rows) => new Set(rows.map((r) => r.date)).size;

function rangeStart(end, days) {
  const date = new Date(end + "T12:00:00");
  date.setDate(date.getDate() - days + 1);
  return localDate(date);
}
function series(rows, getValue, getDate = stamp) {
  const samples = rows
    .map((r) => [getDate(r), getValue(r)])
    .filter(([, v]) => v !== null);
  if (!samples.length) return missing;
  const render = ([when, value]) => when + " " + value;
  if (samples.length === 1) return render(samples[0]) + "（仅 1 次）";
  return render(samples[0]) + " → " + render(samples.at(-1));
}
function dailyAmounts(rows, key) {
  const days = new Map();
  rows.forEach((r) => {
    const n = num(r[key]);
    if (n !== null) days.set(r.date, (days.get(r.date) ?? 0) + n);
  });
  return [...days].map(([date, value]) => ({ date, value }));
}
function nutrientSummary(rows, key, unit) {
  const days = dailyAmounts(rows, key);
  return days.length
    ? pretty(days.reduce((total, d) => total + d.value, 0)) +
        " " +
        unit +
        "（" +
        days.length +
        " 天）"
    : missing;
}
function intakeSection(rows) {
  const meals = rows.filter(
    (r) =>
      r.type === "meal" ||
      r.type === "fluid" ||
      ["food", "drink"].includes(r.type),
  );
  const fields = [
    ["fluid", "液体", "mL"],
    ["protein", "蛋白质", "g"],
    ["sodium", "钠", "mg"],
    ["potassium", "钾", "mg"],
    ["phosphorus", "磷", "mg"],
    ["kcal", "能量", "kcal"],
  ];
  const totals = fields.map(
    ([key, title, unit]) => title + " " + nutrientSummary(meals, key, unit),
  );
  return {
    title: "饮食和液体",
    note: "累计已填数值，括号内为该项有记录的天数。",
    rows: [
      ["区间合计", totals.slice(0, 2).join("　·　")],
      ["矿物质", totals.slice(2, 5).join("　·　")],
      ["热量", totals[5]],
      [
        "日液体首末",
        series(
          dailyAmounts(meals, "fluid"),
          (r) => quantity(r.value, "mL"),
          (r) => r.date.slice(5),
        ),
      ],
      [
        "日蛋白质首末",
        series(
          dailyAmounts(meals, "protein"),
          (r) => quantity(r.value, "g"),
          (r) => r.date.slice(5),
        ),
      ],
    ],
  };
}
function vitalsSection(rows, profile) {
  const weightTrend = (key) =>
    series(rows, (r) => (num(r[key]) === null ? null : quantity(r[key], "kg")));
  return {
    title: "体重与血压",
    rows: [
      ["体重首末", weightTrend("weight")],
      [
        "血压首末",
        series(rows, (r) =>
          num(r.systolic) === null || num(r.diastolic) === null
            ? null
            : r.systolic + "/" + r.diastolic + " mmHg",
        ),
      ],
      ["团队设定干体重", quantity(profile.dryWeight, "kg")],
    ],
  };
}
function dialysisSection(rows, profile, next) {
  const sessions = rows.filter((r) => r.type === "dialysis");
  const method = (r) => String(r.method || r.name || "");
  const pd = sessions.filter(
    (r) => /腹|peritoneal/i.test(method(r)) || !!r.pdMode,
  );
  const pdSet = new Set(pd);
  const hd = sessions.filter(
    (r) => !pdSet.has(r) && /血|hemo/i.test(method(r)),
  );
  const known = new Set([...hd, ...pd]);
  const count = sessions.length
    ? [
        hd.length && "血透 " + hd.length + " 条",
        pd.length && "腹透 " + pd.length + " 条",
        known.size < sessions.length &&
          "方式未注明 " + (sessions.length - known.size) + " 条",
      ]
        .filter(Boolean)
        .join("　·　")
    : missing;
  const result = [["期间记录", count]];
  const latestHd = hd.at(-1);
  if (latestHd) {
    result.push([
      "最近血透",
      [
        stamp(latestHd),
        quantity(latestHd.duration, "分钟"),
        "透前 " + quantity(latestHd.preWeight, "kg"),
        "透后 " + quantity(latestHd.postWeight, "kg"),
      ].join(" · "),
    ]);
    if (hd.filter((r) => num(r.postWeight) !== null).length > 1) {
      result.push([
        "透后体重首末",
        series(hd, (r) =>
          num(r.postWeight) === null ? null : quantity(r.postWeight, "kg"),
        ),
      ]);
    }
  }
  const latestPd = pd.at(-1);
  if (latestPd) {
    const pdMode =
      { manual: "手动换液", automated: "机器腹透" }[latestPd.pdMode] || "腹透";
    const lines = [stamp(latestPd), pdMode];
    if (num(latestPd.duration) !== null)
      lines.push(quantity(latestPd.duration, "分钟"));
    if (
      latestPd.pdMode === "manual" ||
      num(latestPd.fillMl) !== null ||
      num(latestPd.drainMl) !== null
    ) {
      lines.push(
        "入液 " + quantity(latestPd.fillMl, "mL"),
        "排液 " + quantity(latestPd.drainMl, "mL"),
      );
    }
    if (latestPd.pdMode === "automated" || num(latestPd.netUfMl) !== null)
      lines.push("净超滤 " + quantity(latestPd.netUfMl, "mL"));
    if (latestPd.pdMode || latestPd.effluent)
      lines.push("引流液 " + (label(latestPd.effluent, 18) || missing));
    result.push(["最近腹透", lines.join(" · ")]);
    const latestWeight = pd
      .filter((r) => num(r.preWeight) !== null || num(r.postWeight) !== null)
      .at(-1);
    if (latestWeight) {
      const weights = [stamp(latestWeight)];
      if (num(latestWeight.preWeight) !== null)
        weights.push("透前 " + quantity(latestWeight.preWeight, "kg"));
      if (num(latestWeight.postWeight) !== null)
        weights.push("透后 " + quantity(latestWeight.postWeight, "kg"));
      result.push(["腹透最近称重", weights.join(" · ")]);
    }
  }
  const appointment = next
    ? [label(next.date, 10), label(next.time, 5), label(next.center, 32)]
        .filter(Boolean)
        .join(" · ")
    : "未安排";
  result.push(["下次透析安排", appointment]);
  if (profile.method) result.push(["档案内方式", label(profile.method, 25)]);
  return { title: "透析记录", rows: result };
}
function symptomsSection(rows) {
  const counts = new Map();
  rows.forEach((row) => {
    if (!Array.isArray(row.symptoms)) return;
    for (const symptom of new Set(
      row.symptoms.map((s) => label(s, 18)).filter(Boolean),
    )) {
      counts.set(symptom, (counts.get(symptom) || 0) + 1);
    }
  });
  const mostRecorded = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([symptom, count]) => symptom + " " + count + " 条")
    .join(" · ");
  const annotated = rows
    .map((r) => {
      const values = [];
      if (Array.isArray(r.symptoms))
        values.push(...r.symptoms.map((s) => label(s, 18)).filter(Boolean));
      if (r.feeling) values.push("感受 " + label(r.feeling, 22));
      if (num(r.recoveryMinutes) !== null)
        values.push("恢复 " + quantity(r.recoveryMinutes, "分钟"));
      if (r.note) values.push(label(r.note, 100));
      return [stamp(r), label(values.join(" · "), 120)];
    })
    .filter(([, value]) => value);
  return {
    title: "症状和备注",
    note: annotated.length
      ? "共 " +
        annotated.length +
        " 条，展示最近 " +
        Math.min(2, annotated.length) +
        " 条。"
      : "",
    rows: [
      ...(mostRecorded ? [["常记症状", mostRecorded]] : []),
      ...(annotated.length
        ? annotated.slice(-2).reverse()
        : [["本期记录", missing]]),
    ],
  };
}
function makeReport({ profile, records, day, days, selected, demo, question }) {
  const start = rangeStart(day, days);
  const rows = records
    .filter(
      (r) =>
        r && typeof r.date === "string" && r.date >= start && r.date <= day,
    )
    // New entries are prepended. For equal minute stamps keep the last entry at the end.
    .reverse()
    .sort((a, b) =>
      (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")),
    );
  const sections = [];
  if (selected.intake) sections.push(intakeSection(rows));
  if (selected.vitals) sections.push(vitalsSection(rows, profile));
  if (selected.dialysis)
    sections.push(
      dialysisSection(rows, profile, upcomingSession(profile, rows, day)),
    );
  if (selected.symptoms) sections.push(symptomsSection(rows));
  if (question.trim())
    sections.push({
      title: "本次想问医生的问题",
      rows: [["", label(question, 160)]],
    });
  return {
    start,
    day,
    demo,
    days,
    covered: dayCount(rows),
    name: selected.name ? label(profile.name, 35) : "",
    sections,
  };
}

const canvasWidth = 760;
const canvasHeight = (canvasWidth * 297) / 210;
const canvasFont =
  '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const noteText = "本页仅汇总所选期间的自记数据，未填写的项目以“未记录”显示。";
function wrapText(ctx, value, width) {
  const lines = [];
  let line = "";
  for (const char of Array.from(value)) {
    if (line && ctx.measureText(line + char).width > width) {
      lines.push(line.trimEnd());
      line = "";
    }
    line += char;
  }
  if (line) lines.push(line.trim());
  return lines;
}
function writeCanvas(canvas, data) {
  const scale = 3;
  canvas.width = canvasWidth * scale;
  canvas.height = Math.round(canvasHeight * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.textBaseline = "top";
  const margin = 36,
    bodyWidth = canvasWidth - 2 * margin;
  const font = (size, weight = 400) => {
    ctx.font = weight + " " + size + "px " + canvasFont;
  };
  const text = (value, x, y, size, color, weight = 400) => {
    font(size, weight);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const fill = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  fill(0, 0, canvasWidth, canvasHeight, "white");
  fill(margin, 34, 5, 64, "#217b60");
  text("肾伴   /   透析生活记录", margin + 16, 33, 15, "#36705b", 600);
  text("复诊报告", margin + 16, 57, 34, "#163f31", 700);
  const archive = data.demo ? "示例档案" : "个人档案";
  text(
    archive,
    canvasWidth - margin - 77,
    43,
    17,
    data.demo ? "#936520" : "#38745e",
    700,
  );
  text(
    data.start +
      " 至 " +
      data.day +
      "   ·   " +
      data.days +
      " 天中有 " +
      data.covered +
      " 天记录",
    margin,
    118,
    17,
    "#284c3c",
    600,
  );
  const top = data.name ? 176 : 155;
  if (data.name) text("称呼  " + data.name, margin, 145, 14, "#416151");
  const calculate = (size) => {
    font(size);
    let y = top;
    const items = data.sections.map((section) => {
      const begin = y;
      y += size + 14;
      const elements = section.rows.map(([key, value]) => {
        const x = key ? margin + 126 : margin + 10;
        const lines = wrapText(ctx, value, canvasWidth - margin - x - 8);
        const position = y;
        y += lines.length * (size + 4) + 3;
        return { key, lines, x, y: position };
      });
      if (section.note) y += size + 3;
      const end = y;
      y += 12;
      return { section, begin, end, elements };
    });
    return { items, height: y };
  };
  let size = 15,
    layout = calculate(size);
  while (layout.height > canvasHeight - 47 && size > 9) {
    size -= 0.5;
    layout = calculate(size);
  }
  for (const { section, begin, end, elements } of layout.items) {
    fill(margin, begin, bodyWidth, size + 8, "#eaf3ec");
    text(section.title, margin + 10, begin + 3, size + 1, "#205640", 700);
    for (const row of elements) {
      if (row.key) text(row.key, margin + 10, row.y, size - 1, "#496256", 500);
      row.lines.forEach((line, index) =>
        text(line, row.x, row.y + index * (size + 4), size, "#1d372c"),
      );
    }
    if (section.note)
      text(section.note, margin + 10, end - size - 2, size - 2, "#526b5f");
  }
  fill(margin, canvasHeight - 44, bodyWidth, 1, "#d2e1d6");
  text(noteText, margin, canvasHeight - 33, 12, "#54695e");
  text("1 / 1", canvasWidth - margin - 26, canvasHeight - 33, 12, "#54695e");
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function VisitReport({
  profile = emptyProfile,
  records = emptyRecords,
  day = localDate(),
  demo = false,
  onClose,
  notify,
}) {
  const [days, setDays] = useState(7);
  const [selected, setSelected] = useState(allSelected);
  const [question, setQuestion] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const dialog = useRef(null);
  const canvas = useRef(null);
  const titleId = useId();
  const questionId = useId();
  const data = useMemo(
    () => makeReport({ profile, records, day, days, selected, demo, question }),
    [profile, records, day, days, selected, demo, question],
  );
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("vr-report-open");
    return () => {
      node.close();
      document.body.style.overflow = previous;
      document.body.classList.remove("vr-report-open");
    };
  }, []);
  useLayoutEffect(() => {
    let current = true;
    setImageFile(null);
    writeCanvas(canvas.current, data);
    canvas.current.toBlob((blob) => {
      if (current && blob)
        setImageFile(
          new File([blob], "肾伴复诊报告-" + day + ".png", {
            type: "image/png",
          }),
        );
    }, "image/png");
    return () => {
      current = false;
    };
  }, [data, day]);
  const canShare = imageFile && navigator.canShare?.({ files: [imageFile] });
  async function shareImage() {
    if (!imageFile) return;
    try {
      await navigator.share({ files: [imageFile], title: "肾伴复诊报告" });
    } catch (err) {
      if (err.name !== "AbortError")
        notify?.("分享未完成，可以保存图片后自行发送");
    }
  }
  const preview = (
    <article className="vr-paper" aria-label="复诊报告预览">
      <div className="vr-paper-identity">
        <span>肾伴　/　透析生活记录</span>
        <b className={demo ? "vr-demo" : ""}>
          {demo ? "示例档案" : "个人档案"}
        </b>
      </div>
      <h3>复诊报告</h3>
      <div className="vr-period">
        {data.start} 至 {data.day}
      </div>
      <p className="vr-record-days">
        {days} 天中有 {data.covered} 天记录
        {data.name && "　·　称呼 " + data.name}
      </p>
      {data.sections.map((s) => (
        <section key={s.title} className="vr-section">
          <h4>{s.title}</h4>
          <dl>
            {s.rows.map(([key, value], index) => (
              <div key={index} className={key ? "vr-row" : "vr-free-text"}>
                {key && <dt>{key}</dt>}
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {s.note && <p>{s.note}</p>}
        </section>
      ))}
      <p className="vr-report-note">{noteText}</p>
    </article>
  );
  return (
    <>
      <dialog
        ref={dialog}
        className="vr-dialog"
        aria-labelledby={titleId}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) onClose();
        }}
      >
        <div className="vr-dialog-inside">
          <header className="vr-heading">
            <span className="vr-heading-icon">
              <FileText size={22} />
            </span>
            <div>
              <h2 id={titleId}>生成复诊报告</h2>
              <p>选择要带给医生看的记录。</p>
            </div>
            <button
              type="button"
              className="vr-close"
              aria-label="关闭复诊报告"
              onClick={onClose}
            >
              <X size={21} />
            </button>
          </header>
          <div className="vr-content">
            <div className="vr-controls">
              <fieldset>
                <legend>报告时段</legend>
                <div className="vr-range">
                  {[7, 14].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={days === n}
                      onClick={() => setDays(n)}
                    >
                      最近 {n} 天
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>包含内容</legend>
                <div className="vr-toggles">
                  {categories.map(([key, name]) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={selected[key]}
                        onChange={(e) =>
                          setSelected({ ...selected, [key]: e.target.checked })
                        }
                      />
                      {name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label htmlFor={questionId} className="vr-question-label">
                本次想问医生的问题 <small>选填</small>
              </label>
              <textarea
                id={questionId}
                rows={3}
                value={question}
                maxLength={160}
                placeholder="例如：这段时间的记录里，哪些变化需要留意？"
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>
            {preview}
          </div>
          <footer className="vr-actions">
            <button type="button" onClick={() => window.print()}>
              <Printer size={17} />
              打印 / 存为 PDF
            </button>
            {canShare && (
              <button type="button" onClick={shareImage}>
                <Share2 size={17} />
                分享图片
              </button>
            )}
            <button
              type="button"
              className="vr-main-action"
              disabled={!imageFile}
              onClick={() => {
                if (imageFile) saveBlob(imageFile, imageFile.name);
              }}
            >
              <Download size={17} />
              保存图片
            </button>
          </footer>
        </div>
      </dialog>
      {createPortal(
        <div className="vr-print-sheet" aria-hidden="true">
          <style media="print">
            {"@page { size: A4 portrait; margin: 0; }"}
          </style>
          <canvas ref={canvas} />
        </div>,
        document.body,
      )}
    </>
  );
}
export default VisitReport;
