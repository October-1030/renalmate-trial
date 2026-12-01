import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ClipboardList,
  ExternalLink,
  CupSoda,
  GitCompareArrows,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import "./shop.css";

const items = [
  {
    id: "nepro",
    brand: "ABBOTT",
    name: "Nepro 肾用营养饮品",
    shortName: "Nepro",
    flavor: "香草味",
    pack: "237 mL / 盒",
    packUnit: "盒",
    group: "肾用营养配方",
    image: "shop-nepro.webp",
    tone: "blush",
    allergens: "牛奶、大豆",
    protein: 19,
    calories: 420,
    sodium: 250,
    potassium: 225,
    phosphorus: 170,
    fluid: 237,
    carbs: 38,
    ingredients:
      "主要原料包括水、玉米糖浆固体、酪蛋白酸盐、红花籽油、菜籽油、糖和乳蛋白分离物。完整配方见原厂资料。",
    note: "厂商将此配方用于透析人群的营养支持，需在医疗团队指导下使用。半乳糖血症患者不适用。",
    url: "https://www.abbottnutrition.com/our-products/nepro-with-carbsteady",
  },
  {
    id: "prosource",
    brand: "MEDTRITION",
    name: "ProSource 浓缩蛋白液",
    shortName: "ProSource",
    flavor: "原味",
    pack: "30 mL / 袋",
    packUnit: "袋",
    group: "浓缩蛋白液",
    image: "shop-prosource.webp",
    tone: "honey",
    allergens: "牛奶",
    protein: 15,
    calories: 60,
    sodium: 15,
    potassium: 14,
    phosphorus: 49,
    fluid: 30,
    carbs: 0,
    ingredients:
      "蛋白来源为水解胶原蛋白和乳清分离蛋白。原味配方含磷酸、磷酸钠和三氯蔗糖，完整配方见原厂资料。",
    note: "厂商将此配方用于补充蛋白质，需在医疗团队指导下使用，不能作为唯一营养来源。",
    url: "https://www.medtrition.com/wp-content/uploads/2025/07/ProductGuide-ProSourceNocarb.pdf",
  },
  {
    id: "novasource",
    brand: "NESTLÉ HEALTH SCIENCE",
    name: "Novasource Renal 营养配方",
    shortName: "Novasource",
    flavor: "香草味",
    pack: "237 mL / 盒",
    packUnit: "盒",
    group: "肾用营养配方",
    image: "shop-novasource.webp",
    tone: "ocean",
    allergens: "牛奶、大豆",
    protein: 22,
    calories: 475,
    sodium: 220,
    potassium: 230,
    phosphorus: 200,
    fluid: 237,
    carbs: 43,
    ingredients:
      "主要原料包括水、玉米糖浆、菜籽油、牛奶来源的酪蛋白酸盐、大豆分离蛋白和糖。完整配方见原厂资料。",
    note: "厂商将此配方用于包括透析患者在内、有特定营养需求的人群，需在医疗团队指导下使用。",
    url: "https://www.nestlemedicalhub.com/products/novasource-renal",
  },
];

const metrics = [
  ["protein", "蛋白质", "g"],
  ["fluid", "饮品体积", "mL"],
  ["potassium", "钾", "mg"],
  ["phosphorus", "磷", "mg"],
  ["sodium", "钠", "mg"],
  ["calories", "能量", "kcal"],
  ["carbs", "碳水化合物", "g"],
];
const groups = ["全部商品", "肾用营养配方", "浓缩蛋白液"];
const cartKey = "dialysis.shop.inquiry.v1";
const historyPrefix = "dialysis.shop.quote.v1.";
const publicTrial = import.meta.env.VITE_PUBLIC_TRIAL === "true";

function readInquiries() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(historyPrefix))
      .flatMap((key) => {
        try {
          const row = JSON.parse(localStorage.getItem(key));
          return row?.requestKey && Array.isArray(row.items) ? [row] : [];
        } catch {
          return [];
        }
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch {
    return [];
  }
}

function sameSelection(left, right) {
  return (
    left.region === right.region &&
    JSON.stringify(left.items) === JSON.stringify(right.items)
  );
}

async function inquiryApi(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      const info = await res.json().catch(() => ({}));
      throw new Error(
        typeof info.error === "string" ? info.error : `服务返回 ${res.status}`,
      );
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function formatQuote(value, currency) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "待确认";
  try {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(value);
  } catch {
    return `${value} ${currency || ""}`.trim();
  }
}

function InquiryRow({ entry, busy, onRetry, onRefresh }) {
  const quoted = entry.status === "quoted";
  const date = new Date(entry.createdAt);
  return (
    <article className="rs-inquiry">
      <div className="rs-inquiry-heading">
        <strong>{entry.id ? `询价单 ${entry.id}` : "待确认的提交"}</strong>
        <span className={"rs-order-state" + (quoted ? " quoted" : "")}>
          {entry.id ? (quoted ? "已报价" : "待报价") : "提交结果未确认"}
        </span>
      </div>
      <p className="rs-inquiry-sub">
        {Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("zh-CN")} ·{" "}
        {entry.region || "收货地区待确认"}
      </p>
      <ul>
        {entry.items.map((line) => {
          const item = items.find((candidate) => candidate.id === line.id);
          return (
            <li key={line.id}>
              <span>{item?.name || line.id}</span>
              <b>
                {line.quantity} {item?.packUnit || "件"}
              </b>
            </li>
          );
        })}
      </ul>
      {quoted && entry.quote && (
        <div className="rs-quote">
          <dl>
            {[
              ["products", "商品金额"],
              ["shipping", "运费"],
              ["tax", "税费"],
              ["total", "报价合计"],
            ].map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{formatQuote(entry.quote[key], entry.quote.currency)}</dd>
              </div>
            ))}
          </dl>
          {entry.quote.note && <p>商家备注　{entry.quote.note}</p>}
        </div>
      )}
      <button
        className="rs-outline"
        type="button"
        disabled={busy}
        onClick={() => (entry.id ? onRefresh(entry) : onRetry(entry))}
      >
        <RefreshCw size={14} />
        {busy ? "请稍候…" : entry.id ? "刷新报价" : "重试原询价"}
      </button>
    </article>
  );
}

function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(cartKey));
    return Object.fromEntries(
      items
        .filter(
          ({ id }) =>
            Number.isInteger(stored?.[id]) &&
            stored[id] > 0 &&
            stored[id] <= 99,
        )
        .map(({ id }) => [id, stored[id]]),
    );
  } catch {
    return {};
  }
}

function ProductImage({ item, className = "" }) {
  return (
    <div className={`rs-image rs-${item.tone} ${className}`}>
      <img
        src={`${import.meta.env.BASE_URL}images/${item.image}`}
        alt={`${item.name}，${item.flavor}包装`}
      />
    </div>
  );
}

export function ShopPreview({ onOpen }) {
  const item = items[0];
  return (
    <div className="rs-preview">
      <button
        className="rs-preview-row"
        type="button"
        onClick={() => onOpen?.(item.id)}
      >
        <ProductImage item={item} />
        <span>
          <small className="rs-preview-brand">ABBOTT · 雅培</small>
          <strong>{item.name}</strong>
          <small>
            {item.flavor} · {item.pack}
          </small>
          <span className="rs-preview-more">
            查看详情 <ArrowRight size={13} aria-hidden="true" />
          </span>
        </span>
      </button>
    </div>
  );
}

function ShopDialog({ title, children, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => {
      if (element.open) element.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="rs-dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className="rs-dialog-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="rs-icon-btn"
          aria-label="关闭"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <div className="rs-dialog-body">{children}</div>
    </dialog>
  );
}

function Quantity({ value, onChange, name }) {
  return (
    <div className="rs-quantity">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label={`减少${name}数量`}
      >
        <Minus size={16} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= 99}
        aria-label={`增加${name}数量`}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

function NutritionTable({ products, targets, demo }) {
  return (
    <div className="rs-table-scroll">
      <table className="rs-table">
        <caption className="rs-sr">商品标签每份营养含量及个人每日目标</caption>
        <thead>
          <tr>
            <th scope="col">每份标签</th>
            {products.map((item) => (
              <th key={item.id} scope="col">
                {products.length > 1 ? item.shortName : "每份含量"}
              </th>
            ))}
            <th scope="col">{demo ? "示例每日目标" : "个人每日目标"}</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map(([id, label, unit]) => (
            <tr key={id}>
              <th scope="row">{label}</th>
              {products.map((item) => (
                <td key={item.id}>
                  {item[id]} {unit}
                </td>
              ))}
              <td>
                {Number(targets?.[id]) > 0
                  ? `${targets[id]} ${unit}`
                  : ["calories", "carbs"].includes(id)
                    ? "—"
                    : "未设置"}
              </td>
            </tr>
          ))}
          {products.length > 1 && (
            <tr>
              <th scope="row">过敏原</th>
              {products.map((item) => (
                <td key={item.id}>{item.allergens}</td>
              ))}
              <td>—</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function IntakeForm({ product, onLog, onBack }) {
  const [rawAmount, setRawAmount] = useState("");
  const fluid = Number(rawAmount);
  const valid =
    Number.isFinite(fluid) && fluid > 0 && fluid <= Number.MAX_SAFE_INTEGER;
  const scaled = (key) =>
    Math.round(product[key] * (fluid / product.fluid) * 100) / 100;
  function save(event) {
    event.preventDefault();
    if (!valid) return;
    onLog({
      type: "meal",
      name: `${product.name}（${product.flavor}）`,
      fluid,
      protein: scaled("protein"),
      sodium: scaled("sodium"),
      potassium: scaled("potassium"),
      phosphorus: scaled("phosphorus"),
      kcal: scaled("calories"),
    });
  }
  return (
    <form onSubmit={save}>
      <div className="rs-summary">
        <ProductImage item={product} />
        <div>
          <h3>{product.name}</h3>
          <p>
            {product.flavor} · {product.pack}
          </p>
        </div>
      </div>
      <label className="rs-field">
        实际喝下的量（mL）
        <input
          type="number"
          required
          min="0"
          step="any"
          inputMode="decimal"
          value={rawAmount}
          onChange={(event) => setRawAmount(event.target.value)}
          placeholder="填写毫升数"
        />
      </label>
      <p className="rs-body-text">
        按实际饮用量和原厂标签折算，写入今天的饮食与液体记录。询价件数由购物清单单独管理。
      </p>
      {valid && (
        <div className="rs-intake-preview" aria-live="polite">
          <b>本次摄入估算</b>
          <dl>
            {metrics
              .filter(([key]) => key !== "carbs")
              .map(([key, label, unit]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {key === "fluid" ? fluid : scaled(key)} {unit}
                  </dd>
                </div>
              ))}
          </dl>
        </div>
      )}
      <div className="rs-intake-actions">
        <button type="button" className="rs-outline" onClick={onBack}>
          返回标签
        </button>
        <button className="rs-solid" disabled={!valid} type="submit">
          <CupSoda size={16} />
          保存饮用记录
        </button>
      </div>
    </form>
  );
}

function downloadInquiry(cart, region) {
  const lines = [
    "美国营养品代购询价清单",
    new Date().toLocaleDateString("zh-CN"),
    "",
    `收货国家或地区：${region.trim() || "待确认"}`,
    "",
    ...items
      .filter((item) => cart[item.id])
      .map(
        (item) =>
          `${item.name}（${item.flavor}）｜${item.pack}｜${cart[item.id]} ${item.packUnit}\n品牌资料：${item.url}`,
      ),
    "",
    "请确认可购包装、商品价格、运费、税费及预计时效后提供报价。",
    "本清单用于询价，尚未下单或付款。",
  ];
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", lines.join("\r\n")], {
      type: "text/plain;charset=utf-8",
    }),
  );
  link.href = url;
  link.download = "美国营养品代购询价清单.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Shop({
  profile,
  notify,
  initialProductId,
  onLog,
  demo = false,
}) {
  const [cart, setCart] = useState(readCart);
  const [group, setGroup] = useState(groups[0]);
  const [panel, setPanel] = useState(() =>
    items.some((item) => item.id === initialProductId) ? initialProductId : "",
  );
  const [quantity, setQuantity] = useState(1);
  const [logging, setLogging] = useState(false);
  const [region, setRegion] = useState("");
  const [history, setHistory] = useState(readInquiries);
  const [service, setService] = useState("checking");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const actionLock = useRef(false);
  const cartItems = items.filter((item) => cart[item.id]);
  const count = cartItems.reduce((total, item) => total + cart[item.id], 0);
  const product = items.find((item) => item.id === panel);
  const targets = profile?.targets || {};

  async function checkService() {
    setService("checking");
    try {
      const status = await inquiryApi("/api/status");
      setService(status.available === true ? "online" : "offline");
    } catch {
      setService("offline");
    }
  }

  useEffect(() => {
    if (!publicTrial) checkService();
    function sync(event) {
      if (event.key === cartKey || event.key == null) setCart(readCart());
      if (event.key?.startsWith(historyPrefix) || event.key == null)
        setHistory(readInquiries());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function saveEntry(entry) {
    localStorage.setItem(
      historyPrefix + entry.requestKey,
      JSON.stringify(entry),
    );
    setHistory(readInquiries());
  }

  async function submitInquiry(retry) {
    if (actionLock.current) return;
    actionLock.current = true;
    setNotice("");
    const selection = {
      items: cartItems.map((item) => ({
        id: item.id,
        quantity: cart[item.id],
      })),
      region: region.trim(),
    };
    let draft;
    try {
      draft =
        retry ||
        readInquiries().find((row) => !row.id && sameSelection(row, selection));
      if (!draft)
        draft = {
          ...selection,
          requestKey: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
      // Preserve the access credential before sending so a timed-out POST can safely be retried.
      saveEntry(draft);
    } catch {
      setNotice(
        "此浏览器无法保存询价凭证。请下载清单，或在支持本机存储的安全连接中打开。",
      );
      actionLock.current = false;
      return;
    }
    setBusy(draft.requestKey);
    try {
      const result = await inquiryApi("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: draft.items,
          region: draft.region,
          requestKey: draft.requestKey,
        }),
      });
      if (
        typeof result.id !== "string" ||
        !["pending", "quoted"].includes(result.status)
      )
        throw new Error("服务未返回有效的询价单号");
      saveEntry({
        ...draft,
        id: result.id,
        status: result.status,
        createdAt: result.createdAt || draft.createdAt,
        quote: result.quote,
      });
      const savedCart = readCart();
      if (
        Object.keys(savedCart).length === draft.items.length &&
        draft.items.every((line) => savedCart[line.id] === line.quantity)
      ) {
        localStorage.removeItem(cartKey);
        setCart({});
      }
      setService("online");
      setRegion("");
      setPanel("history");
      notify?.("询价已提交，可在这里刷新报价。");
    } catch (error) {
      const reason =
        error.name === "AbortError"
          ? "等待回复超时"
          : error.message === "Failed to fetch"
            ? "暂时无法连接服务"
            : error.message;
      setNotice(`${reason}。尚未确认提交结果，可在“我的询价”重试原询价。`);
    } finally {
      setBusy("");
      actionLock.current = false;
    }
  }

  async function refreshInquiry(entry) {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(entry.requestKey);
    setNotice("");
    try {
      const result = await inquiryApi(
        `/api/inquiries/${encodeURIComponent(entry.id)}`,
        { headers: { Authorization: `Bearer ${entry.requestKey}` } },
      );
      if (
        result.id !== entry.id ||
        !["pending", "quoted"].includes(result.status)
      )
        throw new Error();
      saveEntry({
        ...entry,
        status: result.status,
        quote: result.quote,
        createdAt: result.createdAt || entry.createdAt,
      });
      notify?.(
        result.status === "quoted" ? "已更新商家报价" : "目前仍在等待商家报价",
      );
    } catch {
      setNotice("未能刷新报价，当前显示本机上次保存的状态。请稍后重试。");
    } finally {
      setBusy("");
      actionLock.current = false;
    }
  }

  function openOrders(nextPanel) {
    setNotice("");
    setHistory(readInquiries());
    setPanel(nextPanel);
  }

  function updateCart(id, value) {
    const next = { ...cart };
    if (value > 0) next[id] = Math.min(99, value);
    else delete next[id];
    setCart(next);
    try {
      localStorage.setItem(cartKey, JSON.stringify(next));
    } catch {
      notify?.("浏览器未保存清单，本次使用中仍可下载。");
    }
  }

  function add(item, value) {
    const current = cart[item.id] || 0;
    if (current + value > 99) {
      notify?.("每款最多可加入 99 件，请调整数量。");
      return;
    }
    updateCart(item.id, current + value);
    notify?.(`已将 ${value} ${item.packUnit}${item.shortName} 加入询价清单`);
    setPanel("cart");
  }

  function openProduct(id) {
    setQuantity(1);
    setLogging(false);
    setPanel(id);
  }

  return (
    <section className="rs-shop">
      <header className="rs-heading">
        <div>
          <div className="rs-title-line"><h1>美国营养品代购</h1>{publicTrial && <span className="rs-trial-label">手机体验版</span>}</div>
          <p>{publicTrial
            ? "可对比营养标签、记录饮用量和下载询价清单。体验版未开放在线报价与下单。"
            : "查看原厂营养标签，与透析团队确认后整理询价清单。"}</p>
        </div>
        <div className="rs-shop-actions">
          {!publicTrial && <button
            type="button"
            className="rs-outline"
            onClick={() => openOrders("history")}
          >
            <ClipboardList size={17} />
            我的询价
          </button>}
          <button
            type="button"
            className="rs-solid"
            onClick={() => openOrders("cart")}
          >
            <ShoppingBag size={18} />
            询价清单<span className="rs-count">{count}</span>
          </button>
        </div>
      </header>
      <div className="rs-toolbar">
        <div className="rs-filters" aria-label="商品分类">
          {groups.map((option) => (
            <button
              type="button"
              aria-pressed={group === option}
              key={option}
              onClick={() => setGroup(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="rs-outline"
          onClick={() => setPanel("compare")}
        >
          <GitCompareArrows size={17} />
          对比营养标签
        </button>
      </div>
      <div className="rs-grid">
        {items
          .filter((item) => group === groups[0] || item.group === group)
          .map((item) => (
            <article className="rs-product" key={item.id}>
              <button
                className="rs-product-photo"
                type="button"
                onClick={() => openProduct(item.id)}
                aria-label={`查看${item.name}详情`}
              >
                <ProductImage item={item} />
              </button>
              <div className="rs-product-info">
                <span className="rs-brand">{item.brand}</span>
                <h2>{item.name}</h2>
                <p>
                  {item.flavor} · {item.pack}
                </p>
                <div className="rs-facts">
                  <span>
                    每份蛋白质 <b>{item.protein} g</b>
                  </span>
                  <span>{item.calories} kcal</span>
                </div>
                <button
                  className="rs-text-btn"
                  type="button"
                  onClick={() => openProduct(item.id)}
                >
                  查看标签与规格 <ArrowRight size={16} />
                </button>
              </div>
            </article>
          ))}
      </div>
      <div className="rs-note">
        <ShieldCheck size={21} aria-hidden="true" />
        <p>
          不同口味和版本的配方可能变化，请核对实际包装。代购报价需确认货源、收货地区和运费。
        </p>
      </div>

      {product && logging && (
        <ShopDialog
          key={product.id + "-log"}
          title="记录已饮用量"
          onClose={() => {
            setLogging(false);
            setPanel("");
          }}
        >
          <IntakeForm
            product={product}
            onBack={() => setLogging(false)}
            onLog={(record) => {
              onLog(record);
              setLogging(false);
              setPanel("");
            }}
          />
        </ShopDialog>
      )}
      {product && !logging && (
        <ShopDialog
          key={product.id}
          title="商品与营养标签"
          onClose={() => setPanel("")}
        >
          <div className="rs-summary">
            <ProductImage item={product} />
            <div>
              <span className="rs-brand">{product.brand}</span>
              <h3>{product.name}</h3>
              <p>
                {product.flavor} · {product.pack}
              </p>
              <span className="rs-pill">{product.group}</span>
            </div>
          </div>
          <NutritionTable products={[product]} targets={targets} demo={demo} />
          <div className="rs-allergens">
            <div>
              <small>包装标注的过敏原</small>
              <strong>{product.allergens}</strong>
            </div>
            <div>
              <small>{demo ? "示例" : "个人"}档案过敏原备注</small>
              <strong>{profile?.allergies?.trim() || "未填写"}</strong>
            </div>
          </div>
          <p className="rs-body-text">{product.ingredients}</p>
          <p className="rs-body-text">
            {product.note} 请和营养师核对每份含量与个人饮食安排。
          </p>
          <a
            className="rs-source"
            href={product.url}
            target="_blank"
            rel="noreferrer"
          >
            查看美国原厂资料 <ExternalLink size={14} />
          </a>
          {onLog && (
            <div className="rs-intake-entry">
              <button
                className="rs-outline"
                type="button"
                onClick={() => setLogging(true)}
              >
                <CupSoda size={16} />
                记录已饮用量
              </button>
            </div>
          )}
          <div className="rs-detail-action">
            <div>
              <small>询价数量（{product.packUnit}）</small>
              <Quantity
                value={quantity}
                onChange={setQuantity}
                name={product.shortName}
              />
            </div>
            <button
              type="button"
              className="rs-solid"
              onClick={() => add(product, quantity)}
            >
              <Plus size={17} />
              加入询价清单
            </button>
          </div>
        </ShopDialog>
      )}
      {panel === "compare" && (
        <ShopDialog
          key="compare"
          title="营养标签对比"
          onClose={() => setPanel("")}
        >
          <p className="rs-description">
            按各自一份包装比较。个人每日目标取自健康档案，由你按透析团队的建议填写。
          </p>
          <NutritionTable products={items} targets={targets} demo={demo} />
          <div className="rs-source-links">
            {items.map((item) => (
              <a
                className="rs-source"
                href={item.url}
                target="_blank"
                rel="noreferrer"
                key={item.id}
              >
                {item.shortName} 原厂资料 <ExternalLink size={13} />
              </a>
            ))}
          </div>
        </ShopDialog>
      )}
      {!publicTrial && panel === "history" && (
        <ShopDialog key="history" title="我的询价" onClose={() => setPanel("")}>
          <p className="rs-description">
            本机保存询价凭证。刷新可查看商家最新回复，交易与收款由双方另行确认。
          </p>
          {notice && (
            <p role="status" className="rs-status-message">
              {notice}
            </p>
          )}
          {history.length ? (
            <div className="rs-inquiry-list">
              {history.map((entry) => (
                <InquiryRow
                  key={entry.requestKey}
                  entry={entry}
                  busy={Boolean(busy)}
                  onRetry={submitInquiry}
                  onRefresh={refreshInquiry}
                />
              ))}
            </div>
          ) : (
            <div className="rs-empty">
              <ClipboardList size={36} strokeWidth={1.4} />
              <h3>还没有询价记录</h3>
              <p>在清单中提交商品后，可在这里查看进度。</p>
              <button
                type="button"
                className="rs-solid"
                onClick={() => openOrders("cart")}
              >
                打开询价清单
              </button>
            </div>
          )}
        </ShopDialog>
      )}
      {panel === "cart" && (
        <ShopDialog
          key="cart"
          title="我的代购询价清单"
          onClose={() => setPanel("")}
        >
          {cartItems.length === 0 ? (
            <div className="rs-empty">
              <ClipboardList size={36} strokeWidth={1.4} />
              <h3>清单还是空的</h3>
              <p>选好商品及规格后，可在这里整理数量和下载询价单。</p>
              <button
                type="button"
                className="rs-solid"
                onClick={() => setPanel("")}
              >
                浏览商品 <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="rs-cart-list">
                {cartItems.map((item) => (
                  <div className="rs-cart-row" key={item.id}>
                    <ProductImage item={item} />
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.flavor} · {item.pack}
                      </small>
                      <Quantity
                        value={cart[item.id]}
                        onChange={(value) => updateCart(item.id, value)}
                        name={item.shortName}
                      />
                    </div>
                    <button
                      type="button"
                      className="rs-icon-btn"
                      aria-label={`移除${item.shortName}`}
                      onClick={() => updateCart(item.id, 0)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>
              <label className="rs-field">
                收货国家或地区（选填）
                <input
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  maxLength={80}
                  placeholder="例如：中国大陆、美国"
                />
              </label>
              <div className="rs-note">
                <Package size={20} aria-hidden="true" />
                <p>
                  {publicTrial
                    ? "下载的文本文件仅包含商品、数量和收货地区，可自行发给代购方询价。"
                    : "提交后，商家只会收到商品、数量与收货地区。健康档案和饮食记录留在本机。"}
                </p>
              </div>
              {!publicTrial && service === "offline" && (
                <p className="rs-status-message">
                  当前无法连接询价服务，可先下载清单。{" "}
                  <button
                    type="button"
                    className="rs-reconnect"
                    onClick={checkService}
                  >
                    重新连接
                  </button>
                </p>
              )}
              {notice && (
                <p role="status" className="rs-status-message">
                  {notice}
                </p>
              )}
              <div className="rs-cart-footer">
                <span>
                  共 <b>{count}</b> 件
                </span>
                <div className="rs-shop-actions">
                  <button
                    type="button"
                    className={publicTrial ? "rs-solid" : "rs-outline"}
                    onClick={() => {
                      downloadInquiry(cart, region);
                      notify?.("已生成询价清单文件");
                    }}
                  >
                    <ArrowDownToLine size={16} />
                    下载清单
                  </button>
                  {!publicTrial && <button
                    type="button"
                    className="rs-solid"
                    disabled={Boolean(busy) || service !== "online"}
                    onClick={() => submitInquiry()}
                  >
                    {busy
                      ? "提交中…"
                      : service === "checking"
                        ? "正在连接…"
                        : "提交询价"}
                  </button>}
                </div>
              </div>
            </>
          )}
        </ShopDialog>
      )}
    </section>
  );
}
