import React, { useState } from "react";
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarCheck2,
  Clock3,
  MapPin,
  PencilLine,
  Phone,
  Plus,
} from "lucide-react";
import { localDate } from "./state";
import { asDay, exportAppointment, scheduledFor } from "./schedule";

const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
const titleDay = (key) =>
  asDay(key).toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });

export function DialysisCalendar({
  profile,
  records,
  day,
  next,
  onSave,
  onRecord,
  onProfile,
  demo,
}) {
  const [selected, setSelected] = useState(next?.date || day);
  const [editing, setEditing] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const stamp = asDay(selected);
  const year = stamp.getFullYear();
  const month = stamp.getMonth();
  const first = new Date(year, month, 1, 12);
  const blanks = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0, 12).getDate();
  const planned = scheduledFor(profile, selected);
  const change = profile.scheduleChanges?.[selected];
  const treatments = records.filter((row) => row.type === "dialysis");
  const marked = new Set(treatments.map((row) => row.date));
  const visits = treatments.filter((row) => row.date === selected);
  const phone = /^[+\d\s().-]+$/.test(profile.phone || "")
    ? profile.phone.replace(/[\s().-]/g, "")
    : "";
  function selectDay(date) {
    setSelected(date);
    setEditing(false);
    setDownloaded(false);
  }
  function changeMonth(delta) {
    const last = new Date(year, month + delta + 1, 0, 12).getDate();
    selectDay(
      localDate(
        new Date(year, month + delta, Math.min(last, stamp.getDate()), 12),
      ),
    );
  }
  function update(entry) {
    const scheduleChanges = { ...profile.scheduleChanges };
    if (entry) scheduleChanges[selected] = entry;
    else delete scheduleChanges[selected];
    onSave({ ...profile, scheduleChanges });
    setEditing(false);
    setDownloaded(false);
  }
  function save(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    update({ time: form.get("time"), center: form.get("center").trim() });
  }
  return (
    <div className="calendar-view">
      <div className="cal-settings">
        <span>{demo ? "示例档案" : profile.method || "我的档案"}</span>
        <button className="text-link" onClick={onProfile}>
          设置固定排班 <ChevronRight size={15} />
        </button>
      </div>
      <div className="cal-month">
        <button aria-label="上个月" onClick={() => changeMonth(-1)}>
          <ChevronLeft />
        </button>
        <strong aria-live="polite">
          {year} 年 {month + 1} 月
        </strong>
        <button aria-label="下个月" onClick={() => changeMonth(1)}>
          <ChevronRight />
        </button>
        <button className="cal-today" onClick={() => selectDay(day)}>
          今天
        </button>
      </div>
      <div className="cal-grid">
        {weekdays.map((label) => (
          <span className="cal-weekday" key={label}>
            {label}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={"blank" + i} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const date = localDate(new Date(year, month, index + 1, 12));
          const scheduled = Boolean(scheduledFor(profile, date));
          const recorded = marked.has(date);
          return (
            <button
              key={date}
              className="cal-day"
              aria-pressed={date === selected}
              aria-current={date === day ? "date" : undefined}
              aria-label={
                date +
                (scheduled ? " 有安排" : "") +
                (recorded ? " 已记录" : "")
              }
              onClick={() => selectDay(date)}
            >
              {index + 1}
              <span className="cal-dots">
                {scheduled && <i />}
                {recorded && <i className="done" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="cal-key">
        <span>
          <i />
          有安排
        </span>
        <span>
          <i className="done" />
          已记录
        </span>
      </div>
      <div className="cal-detail" aria-live="polite">
        <h3>
          {titleDay(selected)}
          {change?.skipped && <small>本日安排已取消</small>}
        </h3>
        {visits.map((row) => (
          <p key={row.id}>
            <CalendarCheck2 size={15} />
            {row.time}　{row.method || row.name}已记录
          </p>
        ))}
        {editing ? (
          <form key={selected} onSubmit={save} className="cal-edit">
            <label>
              透析时间
              <input
                aria-label="透析时间"
                name="time"
                type="time"
                defaultValue={planned?.time ?? profile.sessionTime}
              />
            </label>
            <label>
              地点
              <input
                aria-label="透析地点"
                name="center"
                maxLength={120}
                placeholder="可留空"
                defaultValue={planned?.center ?? profile.center}
              />
            </label>
            <div className="cal-controls">
              <button type="submit" className="primary-button">
                <Check size={16} />
                保存当日安排
              </button>
              <button type="button" onClick={() => setEditing(false)}>
                返回
              </button>
            </div>
          </form>
        ) : (
          <>
            {planned ? (
              <>
                <p>
                  <Clock3 size={15} />
                  {planned.time || "时间待定"}
                </p>
                {planned.center && (
                  <p>
                    <MapPin size={15} />
                    {planned.center}
                  </p>
                )}
              </>
            ) : (
              !visits.length && !change?.skipped && <p>当天还没有透析安排</p>
            )}
            <div className="cal-controls">
              {selected <= day && (
                <button
                  className="primary-button"
                  onClick={() => onRecord(selected)}
                >
                  <Plus size={15} />
                  记录透析
                </button>
              )}
              {selected >= day && (
                <button onClick={() => setEditing(true)}>
                  <PencilLine size={15} />
                  {planned ? "修改当天" : "添加安排"}
                </button>
              )}
              {selected >= day && planned && (
                <button
                  onClick={() => {
                    exportAppointment(planned);
                    setDownloaded(true);
                  }}
                >
                  <CalendarPlus size={15} />
                  导出日历
                </button>
              )}
            </div>
            {downloaded && (
              <p className="cal-footnote">
                打开下载的 .ics 文件，可把这一次安排加入手机日历。
              </p>
            )}
            <div className="cal-extras">
              {selected >= day && planned && (
                <button onClick={() => update({ skipped: true })}>
                  取消当天安排
                </button>
              )}
              {selected >= day && change && (
                <button onClick={() => update(null)}>恢复原排班</button>
              )}
              {phone && (
                <a href={"tel:" + phone}>
                  <Phone size={14} />
                  联系透析中心
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
