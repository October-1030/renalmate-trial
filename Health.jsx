import React, { useEffect, useId, useRef, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Droplets,
  HeartPulse,
  NotebookPen,
  Plus,
  ScanHeart,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRound,
  Utensils,
  X,
} from "lucide-react";
import "./health.css";

const kinds = {
  meal: { title: "饮食", action: "饮食记录", Icon: Utensils },
  fluid: { title: "液体", action: "液体记录", Icon: Droplets },
  health: { title: "体征", action: "体征记录", Icon: HeartPulse },
  dialysis: { title: "透析", action: "透析记录", Icon: Activity },
  symptom: { title: "症状", action: "症状记录", Icon: ScanHeart },
};

const nutrients = [
  ["protein", "蛋白质", "g"],
  ["sodium", "钠", "mg"],
  ["potassium", "钾", "mg"],
  ["phosphorus", "磷", "mg"],
  ["kcal", "能量", "kcal"],
];

const targetFields = [...nutrients.slice(0, 4), ["fluid", "液体", "mL"]];
const careMethods = ["血液透析", "腹膜透析", "居家血液透析", "其他"];
const peritonealModes = { manual: "手工换液", automated: "自动机透" };
const symptomsList = [
  "无明显不适",
  "乏力",
  "头晕",
  "肌肉抽筋",
  "恶心",
  "瘙痒",
  "头痛",
  "腹痛",
  "其他",
];
const weekdayOptions = [
  [1, "周一"],
  [2, "周二"],
  [3, "周三"],
  [4, "周四"],
  [5, "周五"],
  [6, "周六"],
  [0, "周日"],
];
const dateValue = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const timeValue = () => new Date().toTimeString().slice(0, 5);
const present = (value) =>
  value !== undefined && value !== null && value !== "";
const numberOrNull = (value) =>
  present(value) && Number.isFinite(Number(value)) ? Number(value) : null;
const onlyValues = (values) =>
  Object.fromEntries(
    Object.entries(values).filter(([, value]) => present(value)),
  );

function cleanDate(day) {
  if (day instanceof Date && !Number.isNaN(day.valueOf()))
    return dateValue(day);
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? day
    : dateValue();
}

function Field({ label, unit, children }) {
  return (
    <label className="hh-field">
      <span>{label}</span>
      <span className={"hh-input-wrap" + (unit ? " hh-unit-input" : "")}>
        {children}
        {unit && <small>{unit}</small>}
      </span>
    </label>
  );
}

function NumericField({
  label,
  name,
  value,
  change,
  unit,
  required = false,
  min = 0,
  max,
  step = "any",
  inputMode = step === 1 ? "numeric" : "decimal",
  placeholder = "选填",
}) {
  return (
    <Field label={label} unit={unit}>
      <input
        type="number"
        name={name}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        required={required}
        value={value ?? ""}
        onChange={(e) => change(name, e.target.value)}
        placeholder={placeholder}
      />
    </Field>
  );
}

function asType(type) {
  if (type === "weight" || type === "bp" || type === "bloodPressure")
    return "health";
  return Object.hasOwn(kinds, type) ? type : "meal";
}

function toggled(items, value) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

function SymptomsFields({ values, change }) {
  function toggleSymptom(label) {
    const selected = values.symptoms || [];
    if (label === "无明显不适") {
      change("symptoms", selected.includes(label) ? [] : [label]);
    } else {
      change(
        "symptoms",
        toggled(
          selected.filter((item) => item !== "无明显不适"),
          label,
        ),
      );
    }
  }
  return (
    <>
      <fieldset className="hh-pick-group">
        <legend>
          当时有哪些症状？<small>可多选</small>
        </legend>
        <div className="hh-pick-list">
          {symptomsList.map((label) => (
            <label key={label}>
              <input
                type="checkbox"
                checked={values.symptoms?.includes(label) || false}
                onChange={() => toggleSymptom(label)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="hh-grid hh-two">
        <Field label="当时的感受">
          <select
            value={values.feeling || ""}
            onChange={(e) => change("feeling", e.target.value)}
          >
            <option value="">选填</option>
            {["感觉不错", "和平时差不多", "有些难受", "很难受"].map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
        </Field>
        <NumericField
          name="recoveryMinutes"
          label="恢复到平时状态用时"
          unit="分钟"
          step={1}
          value={values.recoveryMinutes}
          change={change}
          placeholder="未恢复可留空"
        />
      </div>
    </>
  );
}

function DialysisFields({ values, change, phone }) {
  const pd = values.dialysisMethod === "腹膜透析";
  const safePhone = /^[+\d\s().-]+$/.test(phone || "") ? phone : null;
  return (
    <>
      <div className="hh-grid hh-two">
        <Field label="透析方式">
          <select
            required
            value={values.dialysisMethod}
            onChange={(e) => change("dialysisMethod", e.target.value)}
          >
            <option value="">选择本次方式</option>
            {values.dialysisMethod &&
              !careMethods.includes(values.dialysisMethod) && (
                <option>{values.dialysisMethod}</option>
              )}
            {careMethods.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Field>
        {pd ? (
          <Field label="腹透记录方式">
            <select
              required
              value={values.pdMode}
              onChange={(e) => change("pdMode", e.target.value)}
            >
              <option value="">选择手工或机透</option>
              {Object.entries(peritonealModes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <NumericField
            name="duration"
            label="本次时长"
            unit="分钟"
            min={1}
            step={1}
            value={values.duration}
            change={change}
          />
        )}
        {pd && values.pdMode === "manual" && (
          <>
            <NumericField
              name="fillMl"
              label="本次灌入量"
              unit="mL"
              value={values.fillMl}
              change={change}
            />
            <NumericField
              name="drainMl"
              label="本次引流量"
              unit="mL"
              value={values.drainMl}
              change={change}
            />
          </>
        )}
        {pd && values.pdMode === "automated" && (
          <>
            <NumericField
              name="netUfMl"
              label="机器显示的净超滤量"
              unit="mL"
              min={null}
              inputMode="text"
              value={values.netUfMl}
              change={change}
              placeholder="按读数填写，可为负"
            />
            <NumericField
              name="pdDuration"
              label="本次机透时长"
              unit="分钟"
              min={1}
              step={1}
              value={values.pdDuration}
              change={change}
            />
          </>
        )}
        {pd && (
          <Field label="引流液外观">
            <select
              value={values.effluent || ""}
              onChange={(e) => change("effluent", e.target.value)}
            >
              <option value="">未观察 / 未填写</option>
              {["清亮", "浑浊", "粉红或带血", "其他外观"].map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </Field>
        )}
        {values.dialysisMethod && !pd && (
          <>
            <NumericField
              name="preWeight"
              label="透析前体重"
              unit="kg"
              min={0.1}
              value={values.preWeight}
              change={change}
            />
            <NumericField
              name="postWeight"
              label="透析后体重"
              unit="kg"
              min={0.1}
              value={values.postWeight}
              change={change}
            />
          </>
        )}
      </div>
      {pd && values.effluent === "浑浊" && (
        <p className="hh-contact-note" role="status">
          引流液变浑浊时，请立即联系透析团队。
          {safePhone && (
            <>
              {" "}
              <a href={"tel:" + safePhone.replace(/[\s().-]/g, "")}>
                拨打透析中心电话
              </a>
            </>
          )}{" "}
          <a
            href="https://www.kidney.org/sites/default/files/peritoneal_dialysis.pdf#page=18"
            target="_blank"
            rel="noreferrer"
          >
            美国肾脏基金会说明
          </a>
        </p>
      )}
    </>
  );
}

export function RecordDialog({
  initialType = "meal",
  onClose,
  onSave,
  day,
  profile,
  demo = false,
}) {
  const [type, setType] = useState(asType(initialType));
  const [values, setValues] = useState({
    date: cleanDate(day),
    time: timeValue(),
    mealTime: "正餐",
    fluidName: "饮用水",
    dialysisMethod: profile?.method || "",
    pdMode: "",
  });
  const [error, setError] = useState("");
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    panel?.focus();
    const handleKey = (e) => {
      if (e.key === "Escape") closeRef.current?.();
      if (e.key !== "Tab" || !panel) return;
      const focusable = [
        ...panel.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]',
        ),
      ];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === panel)
      ) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", handleKey);
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);

  function change(key, value) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setError("");
  }

  function save(e) {
    e.preventDefault();
    let item = {};
    if (type === "meal") {
      const name = values.mealName?.trim();
      if (!name) {
        setError("请填写食物或餐点名称。");
        return;
      }
      item = {
        name,
        portion: values.portion?.trim(),
        mealTime: values.mealTime,
        ...Object.fromEntries(
          nutrients.map(([key]) => [key, numberOrNull(values[key])]),
        ),
        fluid: numberOrNull(values.mealFluid),
      };
    } else if (type === "fluid") {
      item = {
        name: values.fluidName,
        fluid: numberOrNull(values.fluidAmount),
      };
    } else if (type === "health") {
      const weight = numberOrNull(values.weight);
      const systolic = numberOrNull(values.systolic);
      const diastolic = numberOrNull(values.diastolic);
      if ((systolic === null) !== (diastolic === null)) {
        setError("请同时填写收缩压和舒张压。");
        return;
      }
      if (weight === null && systolic === null) {
        setError("请填写体重或一组血压。");
        return;
      }
      item = {
        name:
          weight !== null && systolic !== null
            ? "体重与血压"
            : weight !== null
              ? "体重"
              : "血压",
        weight,
        systolic,
        diastolic,
      };
    } else {
      const experience = onlyValues({
        symptoms: values.symptoms?.length ? values.symptoms : null,
        feeling: values.feeling,
        recoveryMinutes: numberOrNull(values.recoveryMinutes),
      });
      if (type === "symptom") {
        if (!Object.keys(experience).length && !values.note?.trim()) {
          setError("请选择一项症状或感受，也可以填写恢复用时或备注。");
          return;
        }
        item = { name: "症状与感受", ...experience };
      } else {
        const method = values.dialysisMethod;
        item = { name: method, method, ...experience };
        if (method === "腹膜透析") {
          item.pdMode = values.pdMode;
          item.effluent = values.effluent;
          if (values.pdMode === "manual") {
            item.fillMl = numberOrNull(values.fillMl);
            item.drainMl = numberOrNull(values.drainMl);
          } else {
            item.netUfMl = numberOrNull(values.netUfMl);
            item.duration = numberOrNull(values.pdDuration);
          }
        } else {
          item.duration = numberOrNull(values.duration);
          item.preWeight = numberOrNull(values.preWeight);
          item.postWeight = numberOrNull(values.postWeight);
        }
      }
    }
    onSave({
      type,
      date: values.date,
      time: values.time,
      ...onlyValues(item),
      ...onlyValues({ note: values.note?.trim() }),
    });
  }

  return (
    <div
      className="hh-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        className="hh-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={demo ? titleId + "-demo" : undefined}
        tabIndex={-1}
      >
        <header className="hh-dialog-header">
          <div className="hh-heading-icon">
            <NotebookPen size={22} />
          </div>
          <h2 id={titleId}>添加记录</h2>
          {demo && (
            <span className="hh-demo-label" id={titleId + "-demo"}>
              示例档案
            </span>
          )}
          <button
            className="hh-icon-btn hh-close"
            type="button"
            aria-label="关闭弹窗"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>
        <form onSubmit={save}>
          <div className="hh-dialog-scroll">
            <div className="hh-type-tabs" aria-label="记录类型">
              {Object.entries(kinds).map(([key, { title, Icon }]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={key === type}
                  className={key === type ? "is-active" : ""}
                  onClick={() => {
                    setType(key);
                    setError("");
                  }}
                >
                  <Icon size={16} />
                  {title}
                </button>
              ))}
            </div>
            <div className="hh-grid hh-two">
              <Field label="记录日期">
                <input
                  type="date"
                  required
                  value={values.date}
                  onChange={(e) => change("date", e.target.value)}
                />
              </Field>
              <Field label="时间">
                <input
                  type="time"
                  required
                  value={values.time}
                  onChange={(e) => change("time", e.target.value)}
                />
              </Field>
            </div>
            {type === "meal" && (
              <>
                <div className="hh-grid hh-two">
                  <Field label="食物名称">
                    <input
                      required
                      maxLength={80}
                      value={values.mealName || ""}
                      placeholder="例如 清蒸鲈鱼"
                      onChange={(e) => change("mealName", e.target.value)}
                    />
                  </Field>
                  <Field label="餐次">
                    <select
                      value={values.mealTime}
                      onChange={(e) => change("mealTime", e.target.value)}
                    >
                      {["正餐", "早餐", "午餐", "晚餐", "加餐"].map(
                        (option) => (
                          <option key={option}>{option}</option>
                        ),
                      )}
                    </select>
                  </Field>
                </div>
                <Field label="实际食用份量">
                  <input
                    value={values.portion || ""}
                    maxLength={60}
                    placeholder="例如 半份，约 100 克"
                    onChange={(e) => change("portion", e.target.value)}
                  />
                </Field>
                <p className="hh-field-note">
                  按实际吃下的份量填写已知营养值，未知项可留空。
                </p>
                <div className="hh-grid hh-three">
                  {nutrients.map(([key, label, unit]) => (
                    <NumericField
                      key={key}
                      name={key}
                      label={label}
                      unit={unit}
                      value={values[key]}
                      change={change}
                    />
                  ))}
                  <NumericField
                    name="mealFluid"
                    label="摄入液体"
                    unit="mL"
                    value={values.mealFluid}
                    change={change}
                  />
                </div>
              </>
            )}
            {type === "fluid" && (
              <>
                <div className="hh-grid hh-two">
                  <Field label="液体种类">
                    <select
                      value={values.fluidName}
                      onChange={(e) => change("fluidName", e.target.value)}
                    >
                      {[
                        "饮用水",
                        "茶或咖啡",
                        "汤或粥",
                        "营养液",
                        "其他饮品",
                      ].map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </Field>
                  <NumericField
                    name="fluidAmount"
                    label="实际摄入量"
                    unit="mL"
                    required
                    min={0.1}
                    value={values.fluidAmount}
                    change={change}
                    placeholder="输入容量"
                  />
                </div>
                <div className="hh-amount-chips" aria-label="常用容量">
                  {[30, 100, 150, 200, 237].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      aria-pressed={Number(values.fluidAmount) === amount}
                      onClick={() => change("fluidAmount", String(amount))}
                    >
                      {amount} mL
                    </button>
                  ))}
                </div>
              </>
            )}
            {type === "health" && (
              <>
                <NumericField
                  name="weight"
                  label="体重"
                  unit="kg"
                  min={0.1}
                  value={values.weight}
                  change={change}
                />
                <div className="hh-grid hh-two">
                  <NumericField
                    name="systolic"
                    label="收缩压"
                    unit="mmHg"
                    min={1}
                    step={1}
                    value={values.systolic}
                    change={change}
                  />
                  <NumericField
                    name="diastolic"
                    label="舒张压"
                    unit="mmHg"
                    min={1}
                    step={1}
                    value={values.diastolic}
                    change={change}
                  />
                </div>
              </>
            )}
            {type === "dialysis" && (
              <DialysisFields
                values={values}
                change={change}
                phone={profile?.phone}
              />
            )}
            {(type === "symptom" || type === "dialysis") && (
              <SymptomsFields values={values} change={change} />
            )}
            <Field label="备注">
              <textarea
                rows={2}
                maxLength={400}
                value={values.note || ""}
                placeholder="选填"
                onChange={(e) => change("note", e.target.value)}
              />
            </Field>
            {error && (
              <p className="hh-error" role="alert">
                {error}
              </p>
            )}
          </div>
          <footer className="hh-dialog-footer">
            <button
              type="button"
              className="hh-btn hh-btn-secondary"
              onClick={onClose}
            >
              取消
            </button>
            <button type="submit" className="hh-btn hh-btn-primary">
              <Check size={17} />
              保存记录
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export function recordDetails(item) {
  const parts = [];
  if (present(item.mealTime)) parts.push(item.mealTime);
  if (present(item.portion)) parts.push(item.portion);
  for (const [key, label, unit] of nutrients) {
    if (present(item[key])) parts.push(label + " " + item[key] + " " + unit);
  }
  if (present(item.fluid)) parts.push("液体 " + item.fluid + " mL");
  if (present(item.weight)) parts.push("体重 " + item.weight + " kg");
  if (present(item.systolic) && present(item.diastolic))
    parts.push("血压 " + item.systolic + "/" + item.diastolic + " mmHg");
  if (present(item.duration)) parts.push("时长 " + item.duration + " 分钟");
  if (present(item.preWeight)) parts.push("透析前 " + item.preWeight + " kg");
  if (present(item.postWeight)) parts.push("透析后 " + item.postWeight + " kg");
  if (peritonealModes[item.pdMode]) parts.push(peritonealModes[item.pdMode]);
  if (present(item.fillMl)) parts.push("灌入 " + item.fillMl + " mL");
  if (present(item.drainMl)) parts.push("引流 " + item.drainMl + " mL");
  if (present(item.netUfMl)) parts.push("净超滤 " + item.netUfMl + " mL");
  if (present(item.effluent)) parts.push("引流液" + item.effluent);
  if (item.symptoms?.length) parts.push(item.symptoms.join("、"));
  if (present(item.feeling)) parts.push("感受：" + item.feeling);
  if (present(item.recoveryMinutes))
    parts.push("恢复用时 " + item.recoveryMinutes + " 分钟");
  return parts.join(" · ");
}

function exportCsv(rows) {
  const headers = [
    "日期",
    "时间",
    "类别",
    "名称",
    "餐次",
    "份量",
    "蛋白质(g)",
    "钠(mg)",
    "钾(mg)",
    "磷(mg)",
    "能量(kcal)",
    "液体(mL)",
    "体重(kg)",
    "收缩压(mmHg)",
    "舒张压(mmHg)",
    "透析时长(分钟)",
    "透析前体重(kg)",
    "透析后体重(kg)",
    "备注",
    "透析方式",
    "腹透记录方式",
    "本次灌入量(mL)",
    "本次引流量(mL)",
    "机器显示的净超滤量(mL)",
    "引流液外观",
    "症状",
    "感受",
    "恢复用时(分钟)",
  ];
  const data = rows.map((r) => [
    r.date,
    r.time,
    kinds[asType(r.type)].title,
    r.name,
    r.mealTime,
    r.portion,
    r.protein,
    r.sodium,
    r.potassium,
    r.phosphorus,
    r.kcal,
    r.fluid,
    r.weight,
    r.systolic,
    r.diastolic,
    r.duration,
    r.preWeight,
    r.postWeight,
    r.note,
    r.type === "dialysis" ? r.method || r.name : "",
    peritonealModes[r.pdMode],
    r.fillMl,
    r.drainMl,
    r.netUfMl,
    r.effluent,
    r.symptoms?.join("、"),
    r.feeling,
    r.recoveryMinutes,
  ]);
  const escape = (value) => {
    let content = String(value ?? "");
    if (
      typeof value === "string" &&
      (/^\s*[=+@-]/.test(content) || /^[\t\r\n]/.test(content))
    )
      content = "'" + content;
    return '"' + content.replace(/"/g, '""') + '"';
  };
  const csv =
    "\ufeff" +
    [headers, ...data].map((row) => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "健康记录-" + dateValue() + ".csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function formattedDate(date) {
  const parsed = new Date(date + "T12:00:00");
  if (Number.isNaN(parsed.valueOf())) return date || "未标注日期";
  return parsed.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

export function HealthPage({
  records = [],
  onAdd,
  onDelete,
  notify,
  children,
}) {
  const [filter, setFilter] = useState("all");
  const [pending, setPending] = useState(null);
  const rows = [...records]
    .filter(
      (r) =>
        filter === "all" ||
        asType(r.type) === filter ||
        (filter === "symptom" &&
          r.type === "dialysis" &&
          (r.symptoms?.length ||
            present(r.feeling) ||
            present(r.recoveryMinutes))),
    )
    .sort((a, b) =>
      String((b.date || "") + (b.time || "")).localeCompare(
        String((a.date || "") + (a.time || "")),
      ),
    );
  const days = new Map();
  rows.forEach((row) => {
    if (!days.has(row.date)) days.set(row.date, []);
    days.get(row.date).push(row);
  });

  return (
    <section className="hh-page">
      <div className="hh-page-head">
        <div>
          <h1>健康记录</h1>
          <p>回顾饮食、液体摄入和透析记录，复诊时可导出。</p>
        </div>
        <button
          className="hh-btn hh-btn-primary"
          onClick={() => onAdd("health")}
        >
          <Plus size={18} />
          添加记录
        </button>
      </div>
      {children}
      <div className="hh-shortcuts">
        {Object.entries(kinds)
          .filter(([key]) => !children || key !== "symptom")
          .map(([key, { title, Icon }]) => (
            <button
              className={"hh-shortcut hh-tone-" + key}
              key={key}
              onClick={() => onAdd(key)}
            >
              <span className="hh-record-icon">
                <Icon size={22} />
              </span>
              <span>记{title}</span>
              <ChevronRight size={16} />
            </button>
          ))}
      </div>
      <div className="hh-paper hh-history">
        <div className="hh-card-heading">
          <div>
            <ClipboardList size={20} />
            <h2>记录明细</h2>
          </div>
          <button
            className="hh-btn hh-btn-secondary hh-export"
            disabled={!rows.length}
            onClick={() => {
              exportCsv(rows);
              notify?.("已导出当前筛选的记录");
            }}
          >
            <ArrowDownToLine size={16} />
            导出 CSV
          </button>
        </div>
        <div className="hh-filter-row" aria-label="按类型筛选">
          {[
            ["all", "全部"],
            ...Object.entries(kinds).map(([key, value]) => [key, value.title]),
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                setPending(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {!rows.length ? (
          <div className="hh-empty">
            <div className="hh-empty-icon">
              <NotebookPen size={27} />
            </div>
            <h3>
              {filter === "all"
                ? "还没有健康记录"
                : "还没有" + kinds[filter].title + "记录"}
            </h3>
            <button
              className="hh-btn hh-btn-secondary"
              onClick={() => onAdd(filter === "all" ? "health" : filter)}
            >
              <Plus size={16} />
              添加第一条记录
            </button>
          </div>
        ) : (
          [...days.entries()].map(([date, items]) => (
            <div className="hh-day-group" key={date || "undated"}>
              <h3>
                <CalendarDays size={15} />
                {formattedDate(date)}
              </h3>
              {items.map((row, index) => {
                const kind = asType(row.type),
                  { Icon, action } = kinds[kind];
                return (
                  <div
                    className={"hh-history-row hh-tone-" + kind}
                    key={row.id ?? index}
                  >
                    <span className="hh-record-icon">
                      <Icon size={19} />
                    </span>
                    <div className="hh-row-copy">
                      <strong>{row.name || action}</strong>
                      {recordDetails(row) && <p>{recordDetails(row)}</p>}
                      {row.note && <p className="hh-row-note">{row.note}</p>}
                    </div>
                    {row.time && <time>{row.time}</time>}
                    {onDelete &&
                      present(row.id) &&
                      (pending === row.id ? (
                        <div className="hh-delete-confirm">
                          <button
                            onClick={() => {
                              onDelete(row.id);
                              setPending(null);
                            }}
                          >
                            确认删除
                          </button>
                          <button onClick={() => setPending(null)}>取消</button>
                        </div>
                      ) : (
                        <button
                          className="hh-icon-btn hh-delete"
                          type="button"
                          aria-label={"删除" + (row.name || action)}
                          onClick={() => setPending(row.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      ))}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function emptyForm(profile) {
  return {
    name: "",
    method: "",
    sessionDate: "",
    sessionTime: "",
    center: "",
    allergies: "",
    ...profile,
    dryWeight: profile?.dryWeight ?? "",
    phone: profile?.phone ?? "",
    weekdays: weekdayOptions
      .map(([day]) => day)
      .filter((day) => profile?.weekdays?.includes(day)),
    targets: { ...profile?.targets },
  };
}

function ProfileSection({ Icon, title, description, children, id }) {
  return (
    <section
      className="hh-paper hh-profile-card"
      id={id}
      tabIndex={id ? -1 : undefined}
    >
      <div className="hh-section-title">
        <span className="hh-heading-icon">
          <Icon size={20} />
        </span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function ProfilePage({
  profile,
  onSave,
  notify,
  demo = false,
  onEnable,
}) {
  const [form, setForm] = useState(() => emptyForm(profile));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  function change(key, value) {
    setForm((prior) => ({ ...prior, [key]: value }));
    setError("");
    setSaved(false);
  }
  function target(key, value) {
    setForm((prior) => ({
      ...prior,
      targets: { ...prior.targets, [key]: value },
    }));
    setSaved(false);
  }
  function submit(e) {
    e.preventDefault();
    if (demo) return;
    const name = form.name.trim();
    if (!name) {
      setError("请填写称呼。");
      return;
    }
    if (!form.sessionDate && (form.sessionTime || form.weekdays.length > 0)) {
      setError("请填写安排的起始日期，或清空时间和重复星期。");
      return;
    }
    const targets = Object.fromEntries(
      targetFields.map(([key]) => [key, numberOrNull(form.targets[key])]),
    );
    const updated = {
      ...profile,
      name,
      method: form.method,
      dryWeight: numberOrNull(form.dryWeight),
      sessionDate: form.sessionDate,
      sessionTime: form.sessionTime,
      weekdays: [...form.weekdays].sort((a, b) => a - b),
      center: form.center.trim(),
      phone: form.phone.trim(),
      allergies: form.allergies.trim(),
      targets,
    };
    onSave(updated);
    setSaved(true);
    notify?.("个人档案已保存");
  }
  return (
    <section className="hh-page">
      <div className="hh-page-head">
        <div>
          <h1>个人档案</h1>
          <p>在这里维护透析安排和照护团队给你的个人目标。</p>
        </div>
      </div>
      {demo && (
        <div className="hh-profile-notice">
          <p>
            示例档案仅供查看。启用自己的档案后，就可以填写透析安排和个人目标。
          </p>
          {onEnable && (
            <button
              type="button"
              className="hh-btn hh-btn-secondary"
              onClick={onEnable}
            >
              填写我的档案
            </button>
          )}
        </div>
      )}
      <form className="hh-profile-form" onSubmit={submit}>
        <fieldset className="hh-profile-fields" disabled={demo}>
          <ProfileSection Icon={UserRound} title="基本资料">
            <div className="hh-grid hh-two">
              <Field label="称呼">
                <input
                  required
                  value={form.name}
                  maxLength={32}
                  onChange={(e) => change("name", e.target.value)}
                  placeholder="填写昵称或称呼"
                />
              </Field>
              <Field label="透析方式">
                <select
                  value={form.method}
                  onChange={(e) => change("method", e.target.value)}
                >
                  <option value="">尚未填写</option>
                  {form.method && !careMethods.includes(form.method) && (
                    <option>{form.method}</option>
                  )}
                  {careMethods.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
            </div>
            <NumericField
              name="dryWeight"
              label="透析团队给出的干体重"
              unit="kg"
              min={0.1}
              value={form.dryWeight}
              change={change}
              placeholder="尚未确定可留空"
            />
            <Field label="已知过敏原">
              <input
                maxLength={160}
                value={form.allergies}
                onChange={(e) => change("allergies", e.target.value)}
                placeholder="例如 牛奶、大豆，可留空"
              />
            </Field>
          </ProfileSection>
          <ProfileSection
            Icon={CalendarDays}
            title="下次透析安排"
            id="session-schedule"
          >
            <div className="hh-grid hh-two">
              <Field label={form.weekdays.length ? "重复安排起始日期" : "日期"}>
                <input
                  type="date"
                  value={form.sessionDate}
                  onChange={(e) => {
                    const value = e.target.value;
                    change("sessionDate", value);
                    if (!value) change("sessionTime", "");
                  }}
                />
              </Field>
              <Field label="时间">
                <input
                  type="time"
                  value={form.sessionTime}
                  onChange={(e) => change("sessionTime", e.target.value)}
                />
              </Field>
            </div>
            <fieldset className="hh-pick-group">
              <legend>
                每周重复<small>可多选</small>
              </legend>
              <div className="hh-pick-list hh-weekdays">
                {weekdayOptions.map(([day, label]) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={form.weekdays.includes(day)}
                      onChange={() =>
                        change("weekdays", toggled(form.weekdays, day))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <p className="hh-field-note">
                {form.weekdays.length
                  ? "从起始日期起，仅在勾选的星期安排透析。"
                  : "留空表示只在所填日期安排一次。"}
              </p>
            </fieldset>
            <Field label="地点">
              <input
                maxLength={120}
                value={form.center}
                onChange={(e) => change("center", e.target.value)}
                placeholder="透析中心或居家，可留空"
              />
            </Field>
            <Field label="透析中心电话">
              <input
                type="tel"
                maxLength={40}
                value={form.phone}
                onChange={(e) => change("phone", e.target.value)}
                placeholder="含区号，可留空"
              />
            </Field>
          </ProfileSection>
          <ProfileSection
            Icon={SlidersHorizontal}
            title="每日营养与液体目标"
            description="请按透析团队给出的每日数值填写，尚未确定的项目可留空。"
          >
            <div className="hh-grid hh-three">
              {targetFields.map(([key, label, unit]) => (
                <NumericField
                  key={key}
                  name={key}
                  label={label}
                  unit={unit}
                  value={form.targets[key]}
                  change={target}
                  min={0.01}
                  placeholder="未设置"
                />
              ))}
            </div>
          </ProfileSection>
          {error && (
            <p className="hh-error" role="alert">
              {error}
            </p>
          )}
          {!demo && (
            <div className="hh-profile-footer">
              <span>
                <ShieldCheck size={16} />
                资料保存在当前浏览器中
              </span>
              <button className="hh-btn hh-btn-primary" type="submit">
                <Check size={17} />
                {saved ? "已保存" : "保存档案"}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </section>
  );
}
