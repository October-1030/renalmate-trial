import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Droplet,
  Egg,
  HeartPulse,
  House,
  Leaf,
  MapPin,
  NotebookText,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  UserRound,
  X,
  Bookmark,
  CalendarCheck2,
  FlaskConical,
  LockKeyhole,
  CircleDot,
  ClipboardList,
  Type,
  FolderInput,
  SmilePlus,
  RefreshCw,
} from "lucide-react";
import Food, { recipes, RecipeDialog, useRecipeFavorites } from "./Food";
import { dailyRecipes } from "./chinese-food";
import Shop, { ShopPreview } from "./Shop";
import { HealthPage, ProfilePage, RecordDialog, recordDetails } from "./Health";
import { DailyCare } from "./DailyCare";
import { VisitReport } from "./VisitReport";
import { DialysisCalendar } from "./Calendar";
import { upcomingSession, asDay } from "./schedule";
import { SpeechControls, VoiceWater } from "./AccessibleCare";
import { localDate, useWorkspace } from "./state";
import "./style.css";
import "./care-tools.css";

const navigation = [
  { id: "overview", label: "今日概览", icon: House },
  { id: "food", label: "饮食管理", icon: Utensils },
  { id: "health", label: "健康记录", icon: Activity },
  { id: "shop", label: "代购商城", icon: ShoppingBag },
  { id: "profile", label: "个人档案", icon: UserRound },
];
const metrics = [
  { key: "protein", name: "蛋白质", unit: "g", icon: Egg, color: "violet" },
  { key: "fluid", name: "液体", unit: "mL", icon: Droplet, color: "blue" },
  { key: "potassium", name: "钾", unit: "mg", icon: Leaf, color: "amber" },
  {
    key: "phosphorus",
    name: "磷",
    unit: "mg",
    icon: FlaskConical,
    color: "leaf",
  },
  { key: "sodium", name: "钠", unit: "mg", icon: CircleDot, color: "blue" },
  { key: "kcal", name: "能量", unit: "kcal", icon: Activity, color: "amber" },
];
function getPage() {
  if (location.hash.startsWith("#shop/")) return "shop";
  const fragment = location.hash.slice(1);
  return navigation.some((link) => link.id === fragment)
    ? fragment
    : "overview";
}
function Dialog({ title, children, onClose, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"rm-dialog " + className}
      onCancel={onClose}
      aria-labelledby="rm-dialog-title"
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-body">
        <div className="rm-dialog-heading">
          <h2 id="rm-dialog-title">{title}</h2>
          <button className="icon-button" aria-label="关闭" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const weekday = (date) => date.toLocaleDateString("zh-CN", { weekday: "long" });
const formatNumber = (value) =>
  Number.isInteger(value)
    ? value.toLocaleString("en-US")
    : Number(value.toFixed(1)).toLocaleString("en-US");
function totalsFor(records) {
  const relevant = records.filter((r) => ["meal", "fluid"].includes(r.type));
  return Object.fromEntries(
    metrics.map((m) => {
      const known = relevant.filter(
        (r) =>
          r[m.key] !== undefined &&
          r[m.key] !== null &&
          r[m.key] !== "" &&
          Number.isFinite(Number(r[m.key])),
      );
      return [
        m.key,
        known.length
          ? known.reduce((total, r) => total + Number(r[m.key]), 0)
          : null,
      ];
    }),
  );
}
function CardHeading({ icon: Icon, children, action, onAction }) {
  return (
    <div className="card-heading">
      <h2>
        {Icon && <Icon className="heading-icon" size={20} strokeWidth={1.9} />}{" "}
        {children}
      </h2>
      {action && (
        <button className="text-link" onClick={onAction}>
          {action}
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}
function Metric({ metric, value, target, missing }) {
  const Icon = metric.icon;
  const ratio =
    target > 0 && value !== null ? Math.min(100, (value * 100) / target) : 0;
  return (
    <div className={"metric " + metric.color}>
      <div className="metric-label">
        <Icon size={16} strokeWidth={1.8} />
        {metric.name}
      </div>
      <div className="metric-value">
        {value === null ? "—" : formatNumber(value)}
        <small>{metric.unit}</small>
      </div>
      <div className="metric-target">
        {target > 0
          ? (metric.key === "fluid" ? "限额 " : "目标 ") +
            formatNumber(Number(target)) +
            " " +
            metric.unit
          : "未设个人目标"}
      </div>
      <div className="meter-track">
        <span style={{ width: ratio + "%" }} />
      </div>
      {missing > 0 && (
        <span className="metric-missing">{missing} 笔饮食未填</span>
      )}
    </div>
  );
}
function CareLinks({ setPanel, openRecord }) {
  return (
    <nav className="care-links" aria-label="透析工具">
      <button onClick={() => setPanel("calendar")}>
        <CalendarDays size={20} />
        <span>透析日历</span>
      </button>
      <button onClick={() => openRecord("symptom")}>
        <SmilePlus size={20} />
        <span>记录症状</span>
      </button>
      <button onClick={() => setPanel("report")}>
        <ClipboardList size={20} />
        <span>复诊报告</span>
      </button>
    </nav>
  );
}

function Dashboard({
  state,
  day,
  changePage,
  setPanel,
  openRecipe,
  openShop,
  openRecord,
  addRecord,
  notify,
  next,
  large,
}) {
  const todayRows = state.records.filter((item) => item.date === day);
  const totals = totalsFor(todayRows);
  const nextDate = next && asDay(next.date);
  const { favorites, toggleFavorite } = useRecipeFavorites();
  const [rotation, setRotation] = useState(0);
  const recent = [...state.records]
    .sort((a, b) =>
      (b.date + " " + (b.time || "")).localeCompare(
        a.date + " " + (a.time || ""),
      ),
    )
    .slice(0, 3);
  return (
    <div className="overview-content">
      {large && (
        <SpeechControls
          next={next}
          totals={totals}
          demo={state.mode === "demo"}
          notify={notify}
          onVoice={() => setPanel("voice")}
        />
      )}
      <CareLinks setPanel={setPanel} openRecord={openRecord} />
      <DailyCare
        profile={state.profile}
        records={state.records}
        day={day}
        onAdd={addRecord}
        onRemove={(id) => {
          state.removeRecord(id);
          notify("已撤销这笔饮水记录");
        }}
        onSaveProfile={state.saveProfile}
        openRecord={openRecord}
        openProfile={() => changePage("profile")}
        notify={notify}
        demo={state.mode === "demo"}
      />
      <div className="dashboard-grid">
        <section className="surface nutrition-card">
          <CardHeading
            icon={Activity}
            action="查看详情"
            onAction={() => setPanel("nutrients")}
          >
            今日已记营养
          </CardHeading>
          <div className="metric-grid">
            {metrics
              .filter((m) => m.key !== "fluid" && m.key !== "kcal")
              .map((m) => (
                <Metric
                  key={m.key}
                  metric={m}
                  value={totals[m.key]}
                  missing={missingCount(todayRows, m.key)}
                  target={state.profile.targets?.[m.key]}
                />
              ))}
          </div>
        </section>
        <section className="surface schedule-card">
          <CardHeading
            icon={CalendarDays}
            action="记透析"
            onAction={() => openRecord("dialysis")}
          >
            {next?.date === day ? "今日透析" : "下次透析"}
          </CardHeading>
          {nextDate ? (
            <div className="session-body">
              <div className="date-tile">
                <span>{nextDate.getMonth() + 1} 月</span>
                <strong>{String(nextDate.getDate()).padStart(2, "0")}</strong>
              </div>
              <div className="session-info">
                <strong>{weekday(nextDate)}</strong>
                <span>
                  <Clock3 />
                  {next.time || "时间待定"}
                </span>
                <span>
                  <MapPin />
                  {next.center || "地点待填"}
                </span>
              </div>
            </div>
          ) : (
            <div className="schedule-empty">
              <CalendarClock size={26} />
              <span>还没有下次透析安排</span>
            </div>
          )}
          <button
            className="schedule-link"
            onClick={() => setPanel("calendar")}
          >
            <CalendarCheck2 size={15} />
            管理透析安排
            <ChevronRight size={15} />
          </button>
        </section>
        <section className="surface recipe-panel">
          <div className="card-heading">
            <h2>
              <Utensils className="heading-icon" size={20} />
              中式家常菜
            </h2>
            <div className="rc-home-actions">
              <button
                className="text-link"
                onClick={() => setRotation((i) => i + 1)}
              >
                <RefreshCw size={14} />
                换一组
              </button>
              <button className="text-link" onClick={() => changePage("food")}>
                全部食谱
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <div className="featured-recipes" aria-live="polite">
            {dailyRecipes(recipes, day, rotation).map((r) => (
              <article className="featured-recipe" key={r.id}>
                <div className="recipe-photo-wrap">
                  <button
                    className="recipe-photo"
                    aria-label={"查看" + r.title}
                    onClick={() => openRecipe(r)}
                  >
                    <img src={r.image} alt={r.title} />
                  </button>
                  <button
                    className={
                      "save-recipe " + (favorites.includes(r.id) ? "saved" : "")
                    }
                    aria-label={
                      (favorites.includes(r.id) ? "取消收藏" : "收藏") + r.title
                    }
                    aria-pressed={favorites.includes(r.id)}
                    onClick={() => toggleFavorite(r.id)}
                  >
                    <Bookmark
                      size={15}
                      fill={favorites.includes(r.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <button className="recipe-title" onClick={() => openRecipe(r)}>
                  {r.title}
                </button>
                <div className="recipe-detail-line">
                  <span>
                    <Clock3 size={12} />
                    {r.minutes} 分钟
                  </span>
                  <i />{" "}
                  <span>
                    {r.protein != null
                      ? "蛋白质 " + r.protein + " g"
                      : r.category}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="surface store-panel">
          <CardHeading
            icon={ShoppingBag}
            action="进入商城"
            onAction={() => changePage("shop")}
          >
            营养商城
          </CardHeading>
          <ShopPreview onOpen={openShop} />
        </section>
      </div>
      <section className="surface rm-recent">
        <CardHeading
          icon={NotebookText}
          action="全部记录"
          onAction={() => changePage("health")}
        >
          近期记录
        </CardHeading>
        {recent.length ? (
          recent.map((r) => (
            <button
              key={r.id}
              className="recent-row"
              onClick={() => changePage("health")}
            >
              <span
                className={"recent-icon " + (r.type === "fluid" ? "water" : "")}
              >
                {r.type === "meal" ? (
                  <Utensils size={18} />
                ) : r.type === "fluid" ? (
                  <Droplet size={18} />
                ) : (
                  <HeartPulse size={18} />
                )}
              </span>
              <span className="recent-text">
                {r.name || "健康记录"}
                <small>
                  {r.date}　{r.time}
                </small>
              </span>
              <span className="recent-value">
                {r.type === "fluid"
                  ? r.fluid + " mL"
                  : r.protein != null
                    ? "蛋白质 " + r.protein + " g"
                    : r.weight
                      ? r.weight + " kg"
                      : r.symptoms?.slice(0, 2).join("、") || r.feeling || ""}
              </span>
              <ChevronRight size={16} />
            </button>
          ))
        ) : (
          <div className="recent-empty">
            还没有健康记录。
            <button className="text-link" onClick={() => openRecord("meal")}>
              记下第一笔 <Plus size={14} />
            </button>
          </div>
        )}
      </section>
      <section className="food-hero" aria-label="饮食灵感">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span />
            饮食灵感
          </span>
          <h2>今日好好吃饭</h2>
          <button className="hero-cta" onClick={() => changePage("food")}>
            探索食谱 <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}

function missingCount(rows, key) {
  return rows.filter(
    (row) => row.type === "meal" && (row[key] == null || row[key] === ""),
  ).length;
}

function RecoverRecords({ rows, onMove, onClose }) {
  const [ids, setIds] = useState([]);
  return (
    <Dialog title="找回示例档案里的记录" onClose={onClose}>
      <p className="dialog-copy">
        请勾选你自己录入的真实记录。转移后可在“我的档案”查看，内置示例数据不会转入。
      </p>
      <div className="recovery-list">
        {rows.map((row) => (
          <label key={row.id}>
            <input
              type="checkbox"
              checked={ids.includes(row.id)}
              onChange={(e) =>
                setIds(
                  e.target.checked
                    ? [...ids, row.id]
                    : ids.filter((id) => id !== row.id),
                )
              }
            />
            <span>
              <strong>{row.name}</strong> · {row.date} {row.time}
              <small>
                {recordDetails(row)} {row.note}
              </small>
            </span>
          </label>
        ))}
      </div>
      <button
        disabled={!ids.length}
        className="primary-button dialog-bottom"
        onClick={() => onMove(ids)}
      >
        转入我的档案（{ids.length} 笔）
      </button>
    </Dialog>
  );
}

function readLargeMode() {
  try {
    return localStorage.getItem("renalmate:large-mode") === "1";
  } catch {
    return false;
  }
}

function App() {
  const [page, setPage] = useState(getPage);
  const [panel, setPanel] = useState("");
  const [recordType, setRecordType] = useState("");
  const [recordDay, setRecordDay] = useState("");
  const [destination, setDestination] = useState("");
  const [pending, setPending] = useState(null);
  const [large, setLarge] = useState(readLargeMode);
  const [recipe, setRecipe] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef();
  function notify(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }
  const state = useWorkspace(() =>
    notify("本机存储不可用，当前更改仅在本次打开期间保留"),
  );
  const [day, setDay] = useState(localDate);
  useEffect(() => {
    const timer = setInterval(() => setDay(localDate()), 30000);
    function onHash() {
      setPage(getPage());
      setPanel("");
      setRecipe(null);
      setRecordType("");
      setPending(null);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", onHash);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);
  const current = navigation.find((n) => n.id === page);
  useEffect(() => {
    document.title = current.label + " · 肾伴";
  }, [current]);
  function changePage(id) {
    setPage(id);
    setRecipe(null);
    setPanel("");
    setRecordType("");
    setPending(null);
    if (getPage() !== id) location.hash = id;
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openRecord(type = "meal", date = day) {
    setPanel("");
    if (state.mode === "demo") {
      setPending({ type, date });
      return;
    }
    setRecordDay(date);
    setDestination(state.mode);
    setRecordType(type);
  }
  function saveEntry(record, target) {
    state.addRecord(record, target);
    notify(target === "personal" ? "已保存到我的档案" : "已保存到示例档案");
  }
  function addRecord(record, target) {
    const now = new Date();
    const entry = {
      date: localDate(now),
      time: now.toTimeString().slice(0, 5),
      ...record,
      id: record.id || crypto.randomUUID(),
    };
    setRecordType("");
    setRecipe(null);
    if (state.mode === "demo" && !target) setPending({ record: entry });
    else saveEntry(entry, target || state.mode);
    return entry.id;
  }
  function chooseDestination(target) {
    setPending(null);
    if (pending.record) {
      saveEntry(pending.record, target);
      return;
    }
    if (target !== state.mode) state.switchMode(target);
    setDestination(target);
    setRecordDay(pending.date);
    setRecordType(pending.type);
  }
  function openSchedule() {
    changePage("profile");
    if (state.mode === "personal") {
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          document
            .getElementById("session-schedule")
            ?.scrollIntoView({ block: "start" }),
        ),
      );
    }
  }
  function toggleMode() {
    state.switchMode(state.mode === "demo" ? "personal" : "demo");
    changePage(state.mode === "demo" ? "profile" : "overview");
    notify(state.mode === "demo" ? "已打开我的档案" : "已打开示例档案");
  }
  const date = new Date(day + "T12:00:00");
  const headerDate =
    date.getFullYear() +
    "年" +
    (date.getMonth() + 1) +
    "月" +
    date.getDate() +
    "日";
  const demo = state.mode === "demo";
  const next = upcomingSession(state.profile, state.records, day);
  const todayTotals = totalsFor(state.records.filter((r) => r.date === day));
  const sizeToggle = (
    <button
      className="size-toggle"
      aria-pressed={large}
      onClick={() => {
        setLarge(!large);
        try {
          localStorage.setItem("renalmate:large-mode", large ? "0" : "1");
        } catch {
          notify("字号设置仅在本次打开期间生效");
        }
      }}
    >
      <Type size={18} />
      {large ? "退出大字" : "长辈模式"}
    </button>
  );
  const recovery = state.movable.length > 0 && (
    <button className="recover-option" onClick={() => setPanel("recover")}>
      <FolderInput size={18} />
      找回示例档案里的记录（{state.movable.length}）<ChevronRight size={15} />
    </button>
  );
  const navButton = (n) => (
    <button
      key={n.id}
      className={"nav-control " + (page === n.id ? "active" : "")}
      aria-current={page === n.id ? "page" : undefined}
      onClick={() => changePage(n.id)}
    >
      <n.icon size={19} strokeWidth={1.8} />
      <span className="nav-full">{n.label}</span>
      {large && (
        <span className="nav-short">
          {
            {
              overview: "首页",
              food: "饮食",
              health: "记录",
              shop: "商城",
              profile: "我的",
            }[n.id]
          }
        </span>
      )}
    </button>
  );
  return (
    <div className={"rm-shell" + (large ? " large-mode" : "")}>
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => changePage("overview")}
          aria-label="肾伴首页"
        >
          <img src={import.meta.env.BASE_URL + "brand.svg"} alt="" />
          <span>
            <strong>肾伴</strong>
            <small>RENALMATE 1.1.8</small>
          </span>
        </button>
        <nav aria-label="主导航">
          <div className="nav-label">健康管理</div>
          {navigation.slice(0, 3).map(navButton)}
          <div className="nav-label second">生活服务</div>
          {navigation.slice(3).map(navButton)}
        </nav>
        <div className="sidebar-foot">
          {sizeToggle}
          <button className="guide-button" onClick={() => setPanel("guide")}>
            <CircleHelp size={18} />
            使用指南
          </button>
          <button
            className="account-button"
            onClick={() => setPanel("account")}
          >
            <span className="account-avatar">
              <UserRound size={21} />
            </span>
            <span className="account-name">
              <strong>{state.profile.name || "我的档案"}</strong>
              <small>{demo ? "示例档案" : "本机档案"}</small>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>
      <div className="mobile-brandbar">
        <button className="brand" onClick={() => changePage("overview")}>
          <img src={import.meta.env.BASE_URL + "brand.svg"} alt="" />
          <strong>肾伴</strong>
          <small>1.1.8</small>
        </button>
        {sizeToggle}
        <button className="mobile-account" onClick={() => setPanel("account")}>
          <UserRound size={16} />
          {demo ? "示例档案" : "我的档案"}
          <ChevronDown size={13} />
        </button>
      </div>
      <main className="rm-main">
        <div className="rm-page-width">
          {state.memoryOnly && (
            <p role="alert" className="storage-alert">
              浏览器无法保存更改。关闭页面前，请到“健康记录”导出备份。
            </p>
          )}
          {page === "overview" && (
            <>
              <header className="overview-header">
                <div>
                  <h1>今日概览</h1>
                  <div className="today-date">
                    <CalendarDays size={15} />
                    <span>{headerDate}</span>
                    <i /> <span>{weekday(date)}</span>
                    {demo && (
                      <button
                        className="demo-indicator"
                        onClick={() => setPanel("account")}
                      >
                        示例档案
                      </button>
                    )}
                  </div>
                </div>
                <button
                  className="primary-button"
                  onClick={() => openRecord("meal")}
                >
                  <Plus size={17} />
                  添加记录
                </button>
              </header>
              <Dashboard
                state={state}
                day={day}
                changePage={changePage}
                setPanel={setPanel}
                openRecipe={setRecipe}
                openRecord={openRecord}
                addRecord={addRecord}
                next={next}
                notify={notify}
                large={large}
                openShop={(id) => {
                  location.hash = "shop/" + id;
                }}
              />
            </>
          )}
          {page === "food" && <Food onLog={addRecord} notify={notify} />}
          {page === "shop" && (
            <Shop
              profile={state.profile}
              demo={demo}
              notify={notify}
              onLog={addRecord}
            />
          )}
          {page === "health" && (
            <HealthPage
              records={state.records}
              onAdd={openRecord}
              onDelete={(id) => {
                state.removeRecord(id);
                notify("记录已删除");
              }}
              profile={state.profile}
              notify={notify}
            >
              <CareLinks setPanel={setPanel} openRecord={openRecord} />
            </HealthPage>
          )}
          {page === "profile" && (
            <>
              {!demo && (
                <div className="mode-banner">
                  <span>
                    <UserRound size={17} />
                    个人档案保存在当前设备
                  </span>
                  <button onClick={toggleMode}>
                    查看示例档案 <ArrowRight size={14} />
                  </button>
                </div>
              )}
              {recovery}
              <ProfilePage
                key={state.mode}
                demo={demo}
                onEnable={toggleMode}
                profile={state.profile}
                onSave={state.saveProfile}
                notify={notify}
              />
            </>
          )}
        </div>
      </main>
      <nav className="mobile-nav" aria-label="手机导航">
        {navigation.map(navButton)}
      </nav>
      {pending && (
        <Dialog title="选择记录要保存的档案" onClose={() => setPending(null)}>
          <p className="dialog-copy">
            当前是示例档案。记录自己的饮食或身体情况，请选“我的档案”。示例数据会单独保留。
          </p>
          {pending.record && (
            <p className="pending-entry">
              <strong>{pending.record.name}</strong>{" "}
              {recordDetails(pending.record)}
            </p>
          )}
          <button
            className="primary-button choose-personal"
            onClick={() => chooseDestination("personal")}
          >
            <UserRound size={18} />
            记入我的档案
          </button>
          <button
            className="account-option"
            onClick={() => chooseDestination("demo")}
          >
            <Sparkles size={18} />
            仅在示例中体验
          </button>
        </Dialog>
      )}
      {recordType && (
        <RecordDialog
          initialType={recordType}
          day={recordDay || day}
          demo={destination === "demo"}
          profile={state.profile}
          onClose={() => setRecordType("")}
          onSave={(row) => addRecord(row, destination)}
        />
      )}
      {recipe && (
        <RecipeDialog
          recipe={recipe}
          onClose={() => setRecipe(null)}
          onLog={addRecord}
        />
      )}
      {panel === "calendar" && (
        <Dialog
          className="calendar-dialog"
          title="透析日历"
          onClose={() => setPanel("")}
        >
          <DialysisCalendar
            profile={state.profile}
            records={state.records}
            day={day}
            next={next}
            demo={demo}
            onSave={state.saveProfile}
            onProfile={openSchedule}
            onRecord={(date) => openRecord("dialysis", date)}
          />
        </Dialog>
      )}
      {panel === "voice" && (
        <Dialog title="记录饮水量" onClose={() => setPanel("")}>
          <VoiceWater onAdd={addRecord} onClose={() => setPanel("")} />
        </Dialog>
      )}
      {panel === "report" && (
        <VisitReport
          profile={state.profile}
          records={state.records}
          day={day}
          demo={demo}
          onClose={() => setPanel("")}
          notify={notify}
        />
      )}
      {panel === "recover" && (
        <RecoverRecords
          rows={state.movable}
          onMove={(ids) => {
            state.moveToPersonal(ids);
            changePage("health");
            notify("所选记录已转入我的档案");
          }}
          onClose={() => setPanel("")}
        />
      )}
      {panel === "nutrients" && (
        <Dialog title="今日营养明细" onClose={() => setPanel("")}>
          <p className="dialog-copy">
            {demo
              ? "以下为示例档案的记录与目标。"
              : "个人目标可按透析团队给出的饮食计划填写。"}
            各项仅汇总当天已填写的数值，空白项显示为“—”。
          </p>
          <div className="all-metrics">
            {metrics.map((m) => (
              <Metric
                key={m.key}
                metric={m}
                value={todayTotals[m.key]}
                missing={missingCount(
                  state.records.filter((r) => r.date === day),
                  m.key,
                )}
                target={state.profile.targets[m.key]}
              />
            ))}
          </div>
          <button
            className="primary-button dialog-bottom"
            onClick={() => changePage("profile")}
          >
            <SlidersHorizontal size={16} />
            查看个人目标
          </button>
        </Dialog>
      )}
      {panel === "account" && (
        <Dialog title="选择使用的档案" onClose={() => setPanel("")}>
          <p className="dialog-copy">
            示例档案用于熟悉功能。我的档案从空白开始，饮食、健康记录与示例分开保存。
          </p>
          <button
            className="account-option"
            onClick={() => {
              if (!demo) toggleMode();
              else setPanel("");
            }}
          >
            <Sparkles />
            示例档案{demo && <Check />}
          </button>
          <button
            className="account-option"
            onClick={() => {
              if (demo) toggleMode();
              else setPanel("");
            }}
          >
            <UserRound />
            我的档案{!demo && <Check />}
          </button>
          {recovery}
          <button
            className="text-link dialog-bottom"
            onClick={() => setPanel("guide")}
          >
            <BookOpen size={16} /> 查看使用指南
          </button>
        </Dialog>
      )}
      {panel === "guide" && (
        <Dialog title="肾伴 1.1.8 使用指南" onClose={() => setPanel("")}>
          <div className="guide-item">
            <CalendarDays />
            <div>
              <h3>安排透析和复诊</h3>
              <p>
                在个人档案填好透析方式、起始日期和每周排班。临时改动可在日历里单独调整并导出到手机日历。复诊前，可将近
                7 天或 14 天的记录整理成一页报告。
              </p>
            </div>
          </div>
          <div className="guide-item">
            <Type />
            <div>
              <h3>长辈模式</h3>
              <p>
                放大文字和按钮。在支持语音的浏览器里，首页还能朗读今日摘要和语音记水，记水前请核对毫升数。
              </p>
            </div>
          </div>
          <div className="guide-item">
            <Utensils />
            <div>
              <h3>从日常饮食开始</h3>
              <p>
                按食材搜索家常菜，或按每份钾、磷、钠含量排序。点开食谱后，可按盘、碗或个数选择吃下的量。备菜份数只影响用料表，记餐时请核对实际食用量。
              </p>
            </div>
          </div>
          <div className="guide-item">
            <HeartPulse />
            <div>
              <h3>使用自己的营养目标</h3>
              <p>
                从个人档案启用“我的档案”，按透析团队给出的计划填写目标。食谱与商品标签供你和营养师核对。
              </p>
              <a
                href="https://www.niddk.nih.gov/health-information/kidney-disease/kidney-failure/hemodialysis/eating-nutrition"
                target="_blank"
                rel="noreferrer"
              >
                NIDDK 血液透析饮食指南 ↗
              </a>
            </div>
          </div>
          <div className="guide-item">
            <ShoppingBag />
            <div>
              <h3>整理美国代购需求</h3>
              <p>
                {import.meta.env.VITE_PUBLIC_TRIAL === "true"
                  ? "切换口味查看美国参考价、箱规和重量。商城按最近公布的美元兑人民币汇率估算每箱到家价和每盒均价。请留意汇率日期。原包装之外，每个包裹的直邮纸箱和填充物暂按 1 磅估重。合寄只加一次，可在商品详情或询价清单改填实际外箱重量。蛋白饮品可按箱或按盒询价，中国大陆按 A 线实重估算包税直邮费，1 磅起算。代购费每单另报。点商品图进入相册，左右滑动切换，放大后可拖动查看标签。可分别对比维生素和营养饮品、记录实际饮用量或下载询价清单。使用前请让透析团队核对配方和用药。"
                  : "查看包装、每份成分和过敏原，加入清单后提交询价。在“我的询价”刷新商家报价，也可以下载清单另行联系。"}
              </p>
            </div>
          </div>
          <div className="guide-item">
            <LockKeyhole />
            <div>
              <h3>记录保存在本机</h3>
              <p>
                健康记录可导出备份。更换浏览器、使用无痕模式或清理站点数据可能导致记录丢失。
              </p>
            </div>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="rm-toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js")
      .catch(() => {}),
  );
}
