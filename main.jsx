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
} from "lucide-react";
import Food, { recipes, RecipeDialog, useRecipeFavorites } from "./Food";
import Shop, { ShopPreview } from "./Shop";
import { HealthPage, ProfilePage, RecordDialog } from "./Health";
import { localDate, useWorkspace } from "./state";
import "./style.css";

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
  const fragment = location.hash.slice(1);
  return navigation.some((link) => link.id === fragment)
    ? fragment
    : "overview";
}
function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="rm-dialog"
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
function Metric({ metric, value, target }) {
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
          ? "目标 " + formatNumber(Number(target)) + " " + metric.unit
          : "未设个人目标"}
      </div>
      <div className="meter-track">
        <span style={{ width: ratio + "%" }} />
      </div>
    </div>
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
}) {
  const todayRows = state.records.filter((item) => item.date === day);
  const totals = totalsFor(todayRows);
  const nextDate =
    state.profile.sessionDate && state.profile.sessionDate >= day
      ? new Date(state.profile.sessionDate + "T12:00:00")
      : null;
  const { favorites, toggleFavorite } = useRecipeFavorites();
  const recent = [...state.records]
    .sort((a, b) =>
      (b.date + " " + (b.time || "")).localeCompare(
        a.date + " " + (a.time || ""),
      ),
    )
    .slice(0, 3);
  return (
    <div className="overview-content">
      <section className="food-hero" aria-label="饮食灵感">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span />
            饮食灵感
          </span>
          <h2>今日好好吃饭</h2>
          <p>从一份新鲜餐盘，开始今天的饮食记录。</p>
          <button className="hero-cta" onClick={() => changePage("food")}>
            探索食谱 <ArrowRight size={16} />
          </button>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="surface nutrition-card">
          <CardHeading
            icon={Activity}
            action="查看详情"
            onAction={() => setPanel("nutrients")}
          >
            今日营养摄入
          </CardHeading>
          <div className="metric-grid">
            {metrics.slice(0, 4).map((m) => (
              <Metric
                key={m.key}
                metric={m}
                value={totals[m.key]}
                target={state.profile.targets?.[m.key]}
              />
            ))}
          </div>
        </section>
        <section className="surface schedule-card">
          <CardHeading icon={CalendarDays}>下次透析</CardHeading>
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
                  {state.profile.sessionTime || "时间待定"}
                </span>
                <span>
                  <MapPin />
                  {state.profile.center || "地点待填"}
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
            onClick={() => changePage("profile")}
          >
            <CalendarCheck2 size={15} />
            管理透析安排
            <ChevronRight size={15} />
          </button>
        </section>
        <section className="surface recipe-panel">
          <CardHeading
            icon={Utensils}
            action="全部食谱"
            onAction={() => changePage("food")}
          >
            精选食谱
          </CardHeading>
          <div className="featured-recipes">
            {recipes.slice(0, 3).map((r) => (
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
                      : ""}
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
    </div>
  );
}

function App() {
  const [page, setPage] = useState(getPage);
  const [panel, setPanel] = useState("");
  const [recordType, setRecordType] = useState("");
  const [recipe, setRecipe] = useState(null);
  const [product, setProduct] = useState("");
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
    setProduct("");
    setRecordType("");
    if (getPage() !== id) location.hash = id;
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function addRecord(record) {
    const now = new Date();
    state.addRecord({
      date: localDate(now),
      time: now.toTimeString().slice(0, 5),
      ...record,
      id: crypto.randomUUID(),
    });
    setRecordType("");
    setRecipe(null);
    notify("已保存到健康记录");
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
  const todayTotals = totalsFor(state.records.filter((r) => r.date === day));
  const navButton = (n) => (
    <button
      key={n.id}
      className={"nav-control " + (page === n.id ? "active" : "")}
      aria-current={page === n.id ? "page" : undefined}
      onClick={() => changePage(n.id)}
    >
      <n.icon size={19} strokeWidth={1.8} />
      <span>{n.label}</span>
    </button>
  );
  return (
    <div className="rm-shell">
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => changePage("overview")}
          aria-label="肾伴首页"
        >
          <img src={import.meta.env.BASE_URL + "brand.svg"} alt="" />
          <span>
            <strong>肾伴</strong>
            <small>RENALMATE</small>
          </span>
        </button>
        <nav aria-label="主导航">
          <div className="nav-label">健康管理</div>
          {navigation.slice(0, 3).map(navButton)}
          <div className="nav-label second">生活服务</div>
          {navigation.slice(3).map(navButton)}
        </nav>
        <div className="sidebar-foot">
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
        </button>
        <button className="mobile-account" onClick={() => setPanel("account")}>
          <UserRound size={16} />
          {demo ? "示例档案" : "我的档案"}
          <ChevronDown size={13} />
        </button>
      </div>
      <main className="rm-main">
        <div className="rm-page-width">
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
                  onClick={() => setRecordType("meal")}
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
                openRecord={setRecordType}
                openShop={(id) => {
                  changePage("shop");
                  setProduct(id);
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
              initialProductId={product}
              onLog={addRecord}
            />
          )}
          {page === "health" && (
            <HealthPage
              records={state.records}
              onAdd={setRecordType}
              onDelete={(id) => {
                state.removeRecord(id);
                notify("记录已删除");
              }}
              profile={state.profile}
              notify={notify}
            />
          )}
          {page === "profile" && (
            <>
              <div className="mode-banner">
                <span>
                  <UserRound size={17} />
                  {demo ? "当前正在查看示例档案" : "个人档案保存在当前设备"}
                </span>
                <button onClick={toggleMode}>
                  {demo ? "启用我的档案" : "查看示例档案"}{" "}
                  <ArrowRight size={14} />
                </button>
              </div>
              <ProfilePage
                key={state.mode}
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
      {recordType && (
        <RecordDialog
          initialType={recordType}
          day={day}
          onClose={() => setRecordType("")}
          onSave={addRecord}
        />
      )}
      {recipe && (
        <RecipeDialog
          recipe={recipe}
          onClose={() => setRecipe(null)}
          onLog={addRecord}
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
          <button
            className="text-link dialog-bottom"
            onClick={() => setPanel("guide")}
          >
            <BookOpen size={16} /> 查看使用指南
          </button>
        </Dialog>
      )}
      {panel === "guide" && (
        <Dialog title="使用指南" onClose={() => setPanel("")}>
          <div className="guide-item">
            <Utensils />
            <div>
              <h3>从日常饮食开始</h3>
              <p>
                在食谱详情中选择实际吃下的份量即可记餐。也可以用“添加记录”登记饮水、体重和血压。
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
                  ? "手机体验版可查看包装、每份成分和过敏原，记录实际饮用量，或下载代购清单。"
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
    navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(() => {}),
  );
}
