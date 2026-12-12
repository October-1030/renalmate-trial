import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  ChevronRight,
  CupSoda,
  Droplets,
  GlassWater,
  Plus,
  Scale,
  SlidersHorizontal,
  Undo2,
  X,
} from "lucide-react";
import { localDate } from "./state";
import "./daily-care.css";

const format = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
const kinds = ["饮用水", "汤 / 粥", "其他液体"];
const shortDate = (day) => (day ? day.slice(5).replace("-", "/") : "");
const numeric = (value) => {
  if (
    value == null ||
    String(value).trim() === "" ||
    !Number.isFinite(Number(value))
  )
    return null;
  return Number(value);
};
const positive = (value) => (numeric(value) > 0 ? Number(value) : null);
const signed = (value) => (value > 0 ? "+" : "") + format.format(value);
const timeNow = () => new Date().toTimeString().slice(0, 5);
const isHd = (method) =>
  typeof method === "string" &&
  (method.includes("血液透析") || method === "血透");

function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      className="dc-dialog"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dc-dialog-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="dc-icon-btn"
          aria-label="关闭"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <div className="dc-dialog-body">{children}</div>
    </dialog>
  );
}

function FluidForm({ onClose, onSave }) {
  const [kind, setKind] = useState(kinds[0]);
  const [amount, setAmount] = useState("");
  const [time, setTime] = useState(timeNow);
  return (
    <Dialog title="记录液体" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (positive(amount) && time) {
            onClose();
            onSave(kind, Number(amount), time);
          }
        }}
      >
        <fieldset className="dc-choice">
          <legend>液体类型</legend>
          {kinds.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={kind === name}
              onClick={() => setKind(name)}
            >
              {name}
            </button>
          ))}
        </fieldset>
        <label className="dc-field">
          实际喝下的量（mL）
          <input
            type="number"
            inputMode="decimal"
            min="0"
            required
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="输入毫升数"
          />
        </label>
        <label className="dc-field">
          饮用时间
          <input
            type="time"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="dc-submit"
          disabled={!positive(amount) || !time}
        >
          保存液体记录
        </button>
      </form>
    </Dialog>
  );
}

function CupForm({ cup, onSave, onClose }) {
  const [amount, setAmount] = useState(cup ?? "");
  return (
    <Dialog title="我的常用杯量" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (positive(amount)) {
            onSave(Number(amount));
            onClose();
          }
        }}
      >
        <label className="dc-field">
          一杯的实际容量（mL）
          <input
            type="number"
            min="0"
            required
            step="any"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="输入杯子容量"
          />
        </label>
        <p className="dc-tip">保存后，可在首页点“一杯”记录喝完的一整杯水。</p>
        <button
          type="submit"
          className="dc-submit"
          disabled={!positive(amount)}
        >
          保存杯量
        </button>
      </form>
    </Dialog>
  );
}

function FluidCard({
  profile,
  records,
  day,
  onAdd,
  onRemove,
  onSaveProfile,
  openProfile,
  notify,
  demo,
}) {
  const [dialog, setDialog] = useState("");
  const [lastQuick, setLastQuick] = useState(null);
  const today = records.filter(
    (r) => r.date === day && (r.type === "fluid" || r.type === "meal"),
  );
  const total = today.reduce(
    (sum, r) => sum + Math.max(numeric(r.fluid) ?? 0, 0),
    0,
  );
  const missingMeals = today.filter(
    (r) => r.type === "meal" && numeric(r.fluid) === null,
  ).length;
  const limit = positive(profile.targets?.fluid);
  const cup = positive(profile.cupSize);
  const diff = limit === null ? null : limit - total;
  const canUndo =
    lastQuick &&
    onRemove &&
    today.some(
      (r) =>
        r.id === lastQuick.id &&
        r.type === "fluid" &&
        r.name === "饮用水" &&
        Number(r.fluid) === lastQuick.amount,
    );

  function record(name, fluid, time, quick) {
    const id = crypto.randomUUID();
    if (quick) setLastQuick({ id, amount: fluid });
    onAdd({
      id,
      type: "fluid",
      name,
      fluid,
      date: day,
      ...(time ? { time } : {}),
    });
  }

  return (
    <section className="dc-card dc-fluid" aria-label="控水助手">
      <div className="dc-card-head">
        <h2>
          <span className="dc-symbol">
            <Droplets />
          </span>
          控水助手
        </h2>
        <button
          type="button"
          className="dc-link"
          onClick={() => setDialog("cup")}
        >
          <SlidersHorizontal size={15} />
          杯量
        </button>
      </div>
      <div className="dc-amount-line">
        <div>
          <span className="dc-caption">今日已记液体</span>
          <strong className="dc-value">
            {format.format(total)} <small>mL</small>
          </strong>
        </div>
        {limit ? (
          <div className={"dc-limit" + (diff < 0 ? " dc-over" : "")}>
            <b>
              {diff < 0 ? "已超过" : "距限额"} {format.format(Math.abs(diff))}{" "}
              mL
            </b>
            <span>
              {demo ? "示例限额" : "每日限额"} {format.format(limit)} mL
            </span>
          </div>
        ) : (
          <button type="button" className="dc-link" onClick={openProfile}>
            填写个人限额 <ChevronRight size={15} />
          </button>
        )}
      </div>
      {limit && (
        <div
          className={"dc-meter" + (diff < 0 ? " dc-over" : "")}
          role="img"
          aria-label={`按已记液体计算，已记 ${format.format(total)} 毫升，限额 ${format.format(limit)} 毫升`}
        >
          <span style={{ width: Math.min(100, (100 * total) / limit) + "%" }} />
        </div>
      )}
      <p className="dc-tip dc-fluid-note">
        {missingMeals
          ? `按现有记录统计，${missingMeals} 笔饮食未填液体量。`
          : "按餐食和饮品中已填写的液体量统计。"}
      </p>
      <div className="dc-quick-heading">
        <span>
          快速记水 <small>mL</small>
        </span>
        <button
          className="dc-link"
          type="button"
          onClick={() => setDialog("fluid")}
        >
          其他容量或汤粥 <ChevronRight size={14} />
        </button>
      </div>
      <div className="dc-quick">
        {[50, 100, 200].map((ml) => (
          <button
            key={ml}
            type="button"
            aria-label={`记水 ${ml} mL`}
            onClick={() => record("饮用水", ml, null, true)}
          >
            <Plus size={14} />
            {ml}
          </button>
        ))}
        {cup ? (
          <button
            type="button"
            className="dc-cup"
            onClick={() => record("饮用水", cup, null, true)}
            aria-label={`记一杯水 ${cup} mL`}
          >
            <GlassWater size={15} />
            一杯 <small>{format.format(cup)}</small>
          </button>
        ) : (
          <button
            type="button"
            className="dc-cup"
            onClick={() => setDialog("cup")}
          >
            <CupSoda size={15} />
            设杯量
          </button>
        )}
      </div>
      {canUndo && (
        <div className="dc-undo">
          <span>刚记入 {format.format(lastQuick.amount)} mL 水</span>
          <button
            type="button"
            className="dc-link"
            onClick={() => {
              onRemove(lastQuick.id);
              setLastQuick(null);
            }}
          >
            <Undo2 size={14} />
            撤销这笔
          </button>
        </div>
      )}
      {dialog === "fluid" && (
        <FluidForm
          onClose={() => setDialog("")}
          onSave={(name, amount, time) => record(name, amount, time, false)}
        />
      )}
      {dialog === "cup" && (
        <CupForm
          cup={cup}
          onClose={() => setDialog("")}
          onSave={(size) => {
            onSaveProfile({ ...profile, cupSize: size });
            notify?.("常用杯量已保存");
          }}
        />
      )}
    </section>
  );
}

// Keep the two weights from a session separate even when its form supplies a single timestamp.
function vitalData(records, day) {
  const rows = records
    .filter((row) => row.date && row.date <= day)
    .map((r, index) => ({ ...r, index }))
    .sort(
      (a, b) =>
        (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")) ||
        a.index - b.index,
    );
  const weights = [];
  const pressures = [];
  const sessions = [];
  rows.forEach((row, order) => {
    const base = { date: row.date, time: row.time || "", order };
    if (row.type === "dialysis") {
      const method = row.method || row.name || "";
      sessions.push({
        ...base,
        method,
        pre: positive(row.preWeight),
        post: positive(row.postWeight),
      });
      for (const [key, label] of [
        ["postWeight", "透后"],
        ["preWeight", "透前"],
      ]) {
        if (positive(row[key]))
          weights.push({ ...base, value: Number(row[key]), label, method });
      }
    } else if (positive(row.weight)) {
      weights.push({ ...base, value: Number(row.weight), label: "称重" });
    }
    if (positive(row.systolic) && positive(row.diastolic)) {
      pressures.push({
        ...base,
        sys: Number(row.systolic),
        dia: Number(row.diastolic),
      });
    }
  });
  return { weights, pressures, sessions };
}

function datedVitals(day, count, data) {
  const end = new Date(day + "T12:00:00");
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end);
    date.setDate(date.getDate() - count + index + 1);
    const key = localDate(date);
    return {
      date: key,
      weight: data.weights.find((w) => w.date === key),
      pressure: data.pressures.find((b) => b.date === key),
    };
  });
}

function intervalDelta(data) {
  const current = data.weights[0];
  if (!current || (current.method != null && !isHd(current.method)))
    return null;
  // A post-to-post difference cannot represent gain between dialysis sessions.
  const paired = data.sessions.find((s) => s.order === current.order);
  const end = paired ? paired.pre : current.value;
  const prior = data.sessions.find((s) => s.order > current.order);
  if (!end || !prior?.post || !isHd(prior.method)) return null;
  if (
    prior.date === current.date &&
    (!prior.time || !current.time || prior.time >= current.time)
  )
    return null;
  return {
    label: paired ? "本次透前较上次透后" : "本次称重较上次透后",
    value: end - prior.post,
    date: prior.date,
    baseline: prior.post,
  };
}

const graphLines = {
  weight: [{ get: (r) => r.weight?.value, color: "#197a60" }],
  pressure: [
    { get: (r) => r.pressure?.sys, color: "#197a60" },
    { get: (r) => r.pressure?.dia, color: "#5267a0" },
  ],
};

function TrendGraph({ rows, metric, mini = false }) {
  const lines = graphLines[metric];
  const values = lines
    .flatMap((line) => rows.map(line.get))
    .filter(Number.isFinite);
  if (!values.length)
    return (
      <div className={"dc-empty-chart" + (mini ? " dc-mini" : "")}>
        {mini ? "近 7 天暂无称重" : "所选时段暂无测量记录"}
      </div>
    );
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(metric === "weight" ? 0.25 : 2, (max - min) * 0.12);
  const width = mini ? 116 : 288,
    height = mini ? 38 : 96;
  const x = (i) => 5 + (i / (rows.length - 1)) * (width - 10);
  const y = (v) => 4 + ((max + pad - v) / (max - min + 2 * pad)) * (height - 8);
  return (
    <div className={"dc-chart" + (mini ? " dc-mini" : "")}>
      {!mini && (
        <p className="dc-chart-range">
          已记范围　{format.format(min)}–{format.format(max)}{" "}
          {metric === "weight" ? "kg" : "mmHg"}
        </p>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${shortDate(rows[0].date)} 至 ${shortDate(rows.at(-1).date)} ${metric === "weight" ? "体重，单位千克" : "血压，单位毫米汞柱"}`}
      >
        {[0.2, 0.55, 0.9].map((fraction) => (
          <line
            key={fraction}
            x1="1"
            x2={width - 1}
            y1={height * fraction}
            y2={height * fraction}
            stroke="#d8e8df"
            strokeDasharray="3 3"
          />
        ))}
        {lines.map((line, idx) => (
          <g key={line.color}>
            {rows.map((row, i) => {
              const v = line.get(row);
              if (!Number.isFinite(v)) return null;
              const previous = i > 0 ? line.get(rows[i - 1]) : null;
              const label =
                metric === "weight"
                  ? `${v} kg`
                  : `${idx ? "舒张压" : "收缩压"} ${v} mmHg`;
              return (
                <g key={row.date}>
                  <title>{`${row.date} · ${label}`}</title>
                  {Number.isFinite(previous) && (
                    <line
                      x1={x(i - 1)}
                      y1={y(previous)}
                      x2={x(i)}
                      y2={y(v)}
                      stroke={line.color}
                      strokeWidth={mini ? 2 : 2.4}
                    />
                  )}
                  <circle
                    cx={x(i)}
                    cy={y(v)}
                    r={mini ? 2.4 : 3}
                    fill={line.color}
                  />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      {!mini && (
        <div className="dc-chart-labels">
          <span>{shortDate(rows[0].date)}</span>
          <span>
            {metric === "weight"
              ? "体重 · kg"
              : "绿：收缩压　蓝：舒张压 · mmHg"}
          </span>
          <span>{shortDate(rows.at(-1).date)}</span>
        </div>
      )}
    </div>
  );
}

function TrendDialog({ day, data, onClose }) {
  const [period, setPeriod] = useState(7);
  const [metric, setMetric] = useState("weight");
  const rows = datedVitals(day, period, data);
  return (
    <Dialog title="体重与血压趋势" onClose={onClose}>
      <div className="dc-trend-options">
        <div className="dc-segment" role="group" aria-label="测量项目">
          {[
            ["weight", "体重"],
            ["pressure", "血压"],
          ].map(([id, name]) => (
            <button
              type="button"
              key={id}
              aria-pressed={metric === id}
              onClick={() => setMetric(id)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="dc-segment" role="group" aria-label="查看天数">
          {[7, 14].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={n === period}
              onClick={() => setPeriod(n)}
            >
              {n} 天
            </button>
          ))}
        </div>
      </div>
      <TrendGraph rows={rows} metric={metric} />
      <p className="dc-tip">
        每天显示最后一笔有效测量。“—”表示当天没有对应记录。
      </p>
      <table className="dc-table">
        <caption className="dc-sr">
          {period} 天每日最后一次{metric === "weight" ? "体重" : "血压"}
        </caption>
        <thead>
          <tr>
            <th>日期</th>
            <th>时间</th>
            <th>
              {metric === "weight" ? "体重（kg）" : "收缩压 / 舒张压（mmHg）"}
            </th>
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((r) => {
            const reading = metric === "weight" ? r.weight : r.pressure;
            return (
              <tr key={r.date}>
                <td>{r.date}</td>
                <td>{reading?.time || "—"}</td>
                <td>
                  {reading
                    ? metric === "weight"
                      ? `${format.format(reading.value)} · ${reading.label}`
                      : `${reading.sys} / ${reading.dia}`
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Dialog>
  );
}

function WeightCard({ profile, records, day, openRecord, openProfile, demo }) {
  const [showTrend, setShowTrend] = useState(false);
  const data = vitalData(records, day);
  const latest = data.weights[0],
    previous = data.weights[1];
  const dry = positive(profile.dryWeight);
  const hd = isHd(profile.method);
  const week = datedVitals(day, 7, data);
  const comparison = hd
    ? intervalDelta(data)
    : latest && previous
      ? { label: "较前次称重", value: latest.value - previous.value }
      : null;
  return (
    <section className="dc-card dc-weight" aria-label="干体重管理">
      <div className="dc-card-head">
        <h2>
          <span className="dc-symbol">
            <Scale />
          </span>
          干体重管理
        </h2>
        <button className="dc-link" type="button" onClick={openProfile}>
          <SlidersHorizontal size={15} />
          设定目标
        </button>
      </div>
      <div className="dc-amount-line">
        <div>
          <span className="dc-caption">
            {latest
              ? `最近体重 · ${shortDate(latest.date)} ${latest.label}`
              : "最近体重"}
          </span>
          <strong className="dc-value">
            {latest ? format.format(latest.value) : "—"} <small>kg</small>
          </strong>
        </div>
        <button
          type="button"
          className="dc-spark"
          aria-label="展开最近七天体重趋势"
          onClick={() => setShowTrend(true)}
        >
          <TrendGraph mini rows={week} metric="weight" />
          {week.some((row) => row.weight) && <small>近 7 天体重</small>}
        </button>
      </div>
      <div className="dc-weight-info">
        <span>
          {demo ? "示例干体重" : "医嘱干体重"}{" "}
          <b>{dry ? `${format.format(dry)} kg` : "未填写"}</b>
        </span>
        {latest && dry && (
          <span>
            与目标相差 <b>{signed(latest.value - dry)} kg</b>
          </span>
        )}
        {comparison ? (
          <span>
            {comparison.label} <b>{signed(comparison.value)} kg</b>
            {comparison.baseline && (
              <small>
                （{shortDate(comparison.date)} ·{" "}
                {format.format(comparison.baseline)} kg）
              </small>
            )}
          </span>
        ) : (
          hd && <span className="dc-muted">待补充透后及后续称重记录</span>
        )}
      </div>
      <div className="dc-weight-actions">
        <button
          type="button"
          className="dc-record"
          onClick={() => openRecord("health")}
        >
          <Plus size={15} />
          记体重 / 血压
        </button>
        <button
          type="button"
          className="dc-link"
          onClick={() => setShowTrend(true)}
        >
          <Activity size={16} />
          查看趋势 <ChevronRight size={14} />
        </button>
      </div>
      {showTrend && (
        <TrendDialog
          day={day}
          data={data}
          onClose={() => setShowTrend(false)}
        />
      )}
    </section>
  );
}

export function DailyCare({
  profile = {},
  records = [],
  day = localDate(),
  onAdd,
  onRemove,
  onSaveProfile,
  openRecord,
  openProfile,
  notify,
  demo = false,
}) {
  return (
    <div className="dc-grid">
      <FluidCard
        {...{
          profile,
          records,
          day,
          onAdd,
          onRemove,
          onSaveProfile,
          openProfile,
          notify,
          demo,
        }}
      />
      <WeightCard
        {...{ profile, records, day, openRecord, openProfile, demo }}
      />
    </div>
  );
}

export default DailyCare;
