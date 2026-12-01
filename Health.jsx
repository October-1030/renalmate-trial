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
        inputMode={step === 1 ? "numeric" : "decimal"}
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

export function RecordDialog({ initialType = "meal", onClose, onSave, day }) {
  const [type, setType] = useState(asType(initialType));
  const [values, setValues] = useState({
    date: cleanDate(day),
    time: timeValue(),
    mealTime: "正餐",
    fluidName: "饮用水",
    dialysisMethod: "血液透析",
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
      item = {
        name: values.dialysisMethod,
        duration: numberOrNull(values.duration),
        preWeight: numberOrNull(values.preWeight),
        postWeight: numberOrNull(values.postWeight),
      };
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
        tabIndex={-1}
      >
        <header className="hh-dialog-header">
          <div className="hh-heading-icon">
            <NotebookPen size={22} />
          </div>
          <h2 id={titleId}>添加记录</h2>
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
              <>
                <div className="hh-grid hh-two">
                  <Field label="透析方式">
                    <select
                      value={values.dialysisMethod}
                      onChange={(e) => change("dialysisMethod", e.target.value)}
                    >
                      {careMethods.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </Field>
                  <NumericField
                    name="duration"
                    label="本次时长"
                    unit="分钟"
                    min={1}
                    step={1}
                    value={values.duration}
                    change={change}
                  />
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
                </div>
              </>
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

function recordDetails(item) {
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
  ]);
  const escape = (value) => {
    let content = String(value ?? "");
    if (/^\s*[=+@-]/.test(content) || /^[\t\r\n]/.test(content))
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

export function HealthPage({ records = [], onAdd, onDelete, notify }) {
  const [filter, setFilter] = useState("all");
  const [pending, setPending] = useState(null);
  const rows = [...records]
    .filter((r) => filter === "all" || asType(r.type) === filter)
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
      <div className="hh-shortcuts">
        {Object.entries(kinds).map(([key, { title, Icon }]) => (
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
    targets: { ...profile?.targets },
  };
}

function ProfileSection({ Icon, title, description, children }) {
  return (
    <section className="hh-paper hh-profile-card">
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

export function ProfilePage({ profile, onSave, notify }) {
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
    const name = form.name.trim();
    if (!name) {
      setError("请填写称呼。");
      return;
    }
    if (form.sessionTime && !form.sessionDate) {
      setError("请填写下次透析日期，或清空时间。");
      return;
    }
    const targets = Object.fromEntries(
      targetFields.map(([key]) => [key, numberOrNull(form.targets[key])]),
    );
    const updated = {
      ...form,
      name,
      center: form.center.trim(),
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
      <form className="hh-profile-form" onSubmit={submit}>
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
          <Field label="已知过敏原">
            <input
              maxLength={160}
              value={form.allergies}
              onChange={(e) => change("allergies", e.target.value)}
              placeholder="例如 牛奶、大豆，可留空"
            />
          </Field>
        </ProfileSection>
        <ProfileSection Icon={CalendarDays} title="下次透析安排">
          <div className="hh-grid hh-two">
            <Field label="日期">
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
          <Field label="地点">
            <input
              maxLength={120}
              value={form.center}
              onChange={(e) => change("center", e.target.value)}
              placeholder="透析中心或居家，可留空"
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
      </form>
    </section>
  );
}
