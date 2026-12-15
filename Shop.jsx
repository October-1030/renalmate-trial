import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ClipboardList,
  Link2,
  ExternalLink,
  CupSoda,
  GitCompareArrows,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ZoomIn,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { families, products as items, itemLabel } from "./products.js";
import {
  cartEstimate,
  caseOption,
  inquiryItems,
  inquirySummary,
  isLoose,
  deliveryEstimate,
  deliveredYuan,
  deliveryText,
  itemDelivery,
  serviceNote,
  perUnitLabel,
  priceDate,
  retailLabel,
  shippingNote,
  usd,
  usPrice,
} from "./us-prices.js";
import {
  defaultBoxLb,
  lineWeight,
  packageWeight,
  pounds,
  validReading,
  weightDate,
  weightLabel,
  withKg,
} from "./shipping-weights.js";
import { ExchangeProvider, RateNotice, useExchange } from "./ExchangeRate.jsx";
import { yuan } from "./exchange-rate.js";
import "./shop.css";

const metrics = [
  ["protein", "蛋白质", "g"],
  ["fluid", "饮品体积", "mL"],
  ["potassium", "钾", "mg"],
  ["phosphorus", "磷", "mg"],
  ["sodium", "钠", "mg"],
  ["calories", "能量", "kcal"],
  ["carbs", "碳水化合物", "g"],
];
const groups = ["全部商品", "肾用维生素", "肾用营养配方", "浓缩蛋白液"];
const cartKey = "dialysis.shop.inquiry.v1";
const weightKey = "dialysis.shop.shipping-weights.v1";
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
          const item = inquiryItems.find(
            (candidate) => candidate.id === line.id,
          );
          return (
            <li key={line.id}>
              <span>{item ? itemLabel(item) : line.id}</span>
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
              ...(entry.quote.serviceFee != null
                ? [["serviceFee", "本单代购费"]]
                : []),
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
      inquiryItems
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
        alt={`${item.brand} ${item.name}，${item.flavor}包装`}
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
          <small className="rs-preview-brand">{item.brand}</small>
          <strong>{item.name}</strong>
          <small>
            {item.flavor} · {item.pack}
          </small>
          <small className="rs-preview-price">
            美国参考价 {retailLabel(item)}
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
        event.stopPropagation();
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

function downloadInquiry(cart, region, readings, fx) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", inquirySummary(cart, region, readings, fx)], {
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

function FlavorPicker({ family, item, onPick }) {
  if (!family || family.length < 2) return null;
  return (
    <div className="rs-flavors" role="group" aria-label={item.name + "口味"}>
      {family.map((option) => (
        <button
          key={option.id}
          aria-pressed={option.id === item.id}
          type="button"
          onClick={() => onPick(option)}
        >
          {option.flavor}
        </button>
      ))}
    </div>
  );
}

function WeightLabel({ item, detail = false }) {
  const pack = packageWeight(item);
  if (!detail)
    return (
      <span className="rs-pack-weight">
        <Package size={15} aria-hidden="true" />
        {weightLabel(item)}
      </span>
    );
  return (
    <section className="rs-weight-detail">
      <div>
        <Package size={17} aria-hidden="true" />
        <strong>
          {pack.label} {withKg(pack.lb)}
        </strong>
      </div>
      {pack.dimensions && <span>原箱长 × 宽 × 高　{pack.dimensions} 英寸</span>}
      <span>{pack.note}</span>
      <div className="rs-weight-credit">
        <span>
          {pack.source} · {weightDate} 核对
        </span>
        <a
          className="rs-source"
          href={pack.url}
          target="_blank"
          rel="noreferrer"
        >
          {pack.linkLabel || "查看重量来源"} <ExternalLink size={13} />
        </a>
      </div>
    </section>
  );
}

function readMeasurements() {
  try {
    const stored = JSON.parse(localStorage.getItem(weightKey));
    const cart = readCart();
    if (!Object.keys(cart).length) return {};
    return Object.fromEntries(
      Object.entries(stored || {}).filter(
        ([id, v]) =>
          (id === "extra" || cart[id]) &&
          typeof v === "string" &&
          v.length <= 10,
      ),
    );
  } catch {
    return {};
  }
}

function WeightEntry({ label, value, placeholder, change }) {
  const invalid = Boolean(value) && !validReading(value);
  return (
    <label className="rs-weight-entry">
      <span>{label}</span>
      <span className="rs-weight-input">
        <input
          type="text"
          inputMode="decimal"
          value={value || ""}
          maxLength={10}
          aria-invalid={invalid}
          placeholder={placeholder}
          onChange={(e) => change(e.target.value.trim())}
        />
        磅
      </span>
      {invalid && (
        <small role="alert">
          请填大于 0 的磅数，最多 3 位小数。留空可恢复默认值。
        </small>
      )}
    </label>
  );
}

function ParcelWeight({ shipment, extra, onExtra, children }) {
  return (
    <section className="rs-shipping-panel" aria-label="直邮包裹重量">
      <div className="rs-load-summary">
        <span>{shipment.goodsTitle}</span>
        <b>{pounds(shipment.goodsLb)}</b>
      </div>
      <div className="rs-outer-box">
        <WeightEntry
          label={
            <>
              外箱和填充物 <em>{shipment.extraLabel}</em>
            </>
          }
          placeholder={String(defaultBoxLb)}
          value={extra}
          change={onExtra}
        />
        <div className="rs-box-help">
          <span>
            {shipment.estimatedExtra ? (
              <>
                每包估重 {defaultBoxLb} 磅，可改填纸箱、胶带和填充物的合计重量。
              </>
            ) : (
              <>填写值替代每包 {defaultBoxLb} 磅估重，只计一次。</>
            )}
          </span>
          {!shipment.estimatedExtra && (
            <button type="button" onClick={() => onExtra("")}>
              恢复估重
            </button>
          )}
        </div>
      </div>
      <div aria-live="polite">
        <div className="rs-load-summary">
          <strong>打包后总重</strong>
          <b>{shipment.incomplete ? "待补重量" : withKg(shipment.lb)}</b>
        </div>
        <p className={shipment.incomplete ? "rs-weight-alert" : ""}>
          {shipment.notes}
        </p>
      </div>
      {children}
    </section>
  );
}

function ShippingPanel({ lines, readings, onChange, shipment }) {
  return (
    <ParcelWeight
      shipment={shipment}
      extra={readings.extra}
      onExtra={(extra) => onChange({ ...readings, extra })}
    >
      <details>
        <summary>填写商品原包装实称重量</summary>
        <p>
          每项只填一件含原包装的重量，不含直邮外箱。留空使用参考值。清单会乘以数量，填写结果保存在本机。
        </p>
        {lines.map(({ item }) => {
          const lb = lineWeight(item, 1).lb;
          return (
            <WeightEntry
              key={item.id}
              label={item.shortName + " · 每" + item.packUnit}
              placeholder={
                lb == null ? "待实称" : String(Number(lb.toFixed(3)))
              }
              value={readings[item.id]}
              change={(v) => onChange({ ...readings, [item.id]: v })}
            />
          );
        })}
        {lines.some(({ item }) => readings[item.id]) && (
          <button
            className="rs-outline"
            type="button"
            onClick={() =>
              onChange(readings.extra ? { extra: readings.extra } : {})
            }
          >
            恢复商品参考重量
          </button>
        )}
      </details>
    </ParcelWeight>
  );
}

function YuanDelivery({ total, item, quantity }) {
  const { fx } = useExchange();
  const rows = deliveredYuan(total, fx, item, quantity);
  if (!rows.length) return null;
  return (
    <span className="rs-yuan">
      {rows.map(([label, amount]) => (
        <span key={label}>
          <span>{label}约</span>
          <b>{amount}</b>
        </span>
      ))}
    </span>
  );
}

function DeliveryCard({ item }) {
  const { fx } = useExchange();
  const full = caseOption(item);
  const estimate = itemDelivery(full);
  const text = deliveryText(estimate);
  return (
    <>
      <YuanDelivery total={estimate.total} item={full} quantity={1} />
      <WeightLabel item={item} />
      <div className="rs-delivery-card">
        <span className="rs-box-line">
          外箱估重 {defaultBoxLb} 磅
          {estimate.shipment.lb != null && (
            <> · 打包约 {pounds(estimate.shipment.lb)}</>
          )}
        </span>
        <span>
          包税直邮 {text.freight}
          {fx && estimate.fee != null && (
            <span className="rs-approx"> ≈ {yuan(estimate.fee, fx)}</span>
          )}
        </span>
        {!estimate.status && (
          <span>
            到家约 <b>{text.total}</b> / {full.packUnit}
          </span>
        )}
      </div>
    </>
  );
}

function DeliveryBreakdown({
  estimate,
  selected,
  quantity,
  loose = false,
  line,
}) {
  const { fx } = useExchange();
  const amounts = deliveryText(estimate);
  const { shipment, total, domestic } = estimate;
  const units =
    selected && (selected.packUnit === "箱" ? usPrice(selected).units : 1);
  const perCarton = selected && total != null && quantity * units > 1;
  const unitName = selected?.innerUnit || selected?.packUnit;
  return (
    <div className="rs-delivery-breakdown" aria-live="polite">
      <div className="rs-cost-row">
        <span>
          {selected
            ? quantity + " " + selected.packUnit + "商品价"
            : "商品参考合计"}
        </span>
        <b>
          {usd(estimate.subtotal)}
          {fx && (
            <span className="rs-approx"> ≈ {yuan(estimate.subtotal, fx)}</span>
          )}
        </b>
      </div>
      <div className="rs-cost-row">
        <span>包税直邮费</span>
        <b>
          {amounts.freight}
          {fx && estimate.fee != null && (
            <span className="rs-approx"> ≈ {yuan(estimate.fee, fx)}</span>
          )}
        </b>
      </div>
      {domestic && (
        <small className="rs-rate-basis">
          {shippingNote}
          {estimate.billedLb != null && (
            <span>
              {" "}
              ·{" "}
              {shipment.lb < estimate.billedLb
                ? "按 1 磅计费"
                : "按 " + pounds(shipment.lb)}
            </span>
          )}
        </small>
      )}
      <div className="rs-cost-row rs-cost-final">
        <strong>预估到家价</strong>
        <strong>{amounts.total}</strong>
      </div>
      {perCarton && (
        <span className="rs-unit-total">
          到家折合 {usd(Math.round(total / (quantity * units)))} / {unitName}
        </span>
      )}
      <YuanDelivery
        total={total}
        item={selected || line?.item}
        quantity={quantity || line?.quantity}
      />
      <div className="rs-cost-row rs-fee-line">
        <span>代购费</span>
        <b>每单另报，未计入</b>
      </div>
      <RateNotice compact />
      <small>{estimate.notes}</small>
      {loose && <small>散件按整箱比例估算，能否拆售及实际单价待确认。</small>}
    </div>
  );
}

function PriceTag({ item, order }) {
  const { fx } = useExchange();
  const detail = Boolean(order);
  const { cents, units, store, source } = usPrice(item);
  return (
    <div
      className={detail ? "rs-price-detail" : "rs-price-card"}
      aria-live="polite"
    >
      {detail && (
        <span className="rs-price-date">美国零售参考价 · {priceDate} 核对</span>
      )}
      <div className="rs-price-line">
        <strong>{usd(cents)}</strong>
        <span>{units > 1 ? "/ 箱" : "/ 瓶"}</span>
        {units > 1 && (
          <b>
            每箱 {units} {item.packUnit}
          </b>
        )}
      </div>
      {fx && (
        <span className="rs-goods-yuan">
          商品约 {yuan(cents, fx)} / {units > 1 ? "箱" : "瓶"}
        </span>
      )}
      {units > 1 && <span className="rs-each">商品{perUnitLabel(item)}</span>}
      {detail ? (
        <>
          <ParcelWeight
            shipment={order.estimate.shipment}
            extra={order.extra}
            onExtra={order.setExtra}
          />
          <DeliveryBreakdown
            estimate={order.estimate}
            selected={order.selected}
            quantity={order.quantity}
          />
          <a
            className="rs-source"
            href={source}
            target="_blank"
            rel="noreferrer"
          >
            价格来源 · {store}
            <ExternalLink size={13} />
          </a>
          <WeightLabel item={item} detail />
        </>
      ) : (
        <DeliveryCard item={item} />
      )}
    </div>
  );
}

function InquiryAction({ product, add, order }) {
  const { fx } = useExchange();
  const { wholeCase, setWholeCase, quantity, setQuantity, selected, estimate } =
    order;
  const units = usPrice(product).units;
  return (
    <div className="rs-detail-action">
      <div className="rs-ask-controls">
        {units > 1 ? (
          <div className="rs-order-unit" role="group" aria-label="询价单位">
            {[true, false].map((isCase) => (
              <button
                type="button"
                key={String(isCase)}
                aria-pressed={wholeCase === isCase}
                onClick={() => {
                  if (wholeCase !== isCase) {
                    setWholeCase(isCase);
                    setQuantity(1);
                    order.setExtra("");
                  }
                }}
              >
                {isCase ? "按箱" : "按" + product.packUnit}
              </button>
            ))}
          </div>
        ) : (
          <small>询价数量（瓶）</small>
        )}
        <Quantity
          value={quantity}
          onChange={setQuantity}
          name={selected.shortName}
        />
      </div>
      <div className="rs-ask-amount">
        <small aria-live="polite">
          {quantity} {selected.packUnit}{" "}
          {estimate.status ||
            "到家约 " +
              (fx ? yuan(estimate.total, fx) : deliveryText(estimate).total)}
        </small>
        <small aria-live="polite" className="rs-ask-weight">
          {fx && estimate.total != null && (
            <span>{deliveryText(estimate).total} · </span>
          )}
          代购费另报
        </small>
        <button
          type="button"
          className="rs-solid"
          onClick={() => add(selected, quantity, order.extra)}
        >
          <Plus size={17} />
          加入询价清单
        </button>
      </div>
      {isLoose(selected) && (
        <small className="rs-split">
          散件按整箱比例估算，能否拆售及实际单价待确认。
        </small>
      )}
    </div>
  );
}

function ProductCard({ family, item, onPick, onOpen }) {
  return (
    <article className="rs-product">
      <button
        className="rs-product-photo"
        type="button"
        onClick={onOpen}
        aria-label={"查看" + item.name + "详情"}
      >
        <ProductImage item={item} />
      </button>
      <div className="rs-product-info">
        <span className="rs-brand">
          {item.brand}
          {item.brandZh && " · " + item.brandZh}
        </span>
        <h2>{item.name}</h2>
        <p>
          {item.flavor} · {item.pack}
        </p>
        <PriceTag item={item} />
        <div className="rs-facts">
          {item.vitamins ? (
            item.highlights.map((nutrient) => {
              const [, value, unit] = item.vitamins.find(
                ([name]) => name === nutrient,
              );
              return (
                <span key={nutrient}>
                  {nutrient}{" "}
                  <b>
                    {value} {unit}
                  </b>
                </span>
              );
            })
          ) : (
            <>
              <span>
                蛋白质 <b>{item.protein} g</b>
              </span>
              <span>{item.calories} kcal</span>
            </>
          )}
        </div>
        <FlavorPicker family={family} item={item} onPick={onPick} />
        <button className="rs-text-btn" type="button" onClick={onOpen}>
          查看标签与规格 <ArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}

function CopyProductLink({ item }) {
  const [status, setStatus] = useState("");
  const link = location.origin + location.pathname + "#shop/" + item.id;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return (
    <>
      <button
        type="button"
        className="rs-copy-link"
        onClick={copyLink}
        aria-live="polite"
      >
        <Link2 size={16} />
        {status === "copied" ? "链接已复制" : "复制商品链接"}
      </button>
      {status === "manual" && (
        <label className="rs-manual-link">
          长按复制链接
          <input
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </>
  );
}

function ProductGallery({ item }) {
  const [picture, setPicture] = useState("");
  return (
    <>
      <div className="rs-gallery">
        <button
          type="button"
          className="rs-enlarge"
          aria-label="放大包装"
          onClick={() => setPicture("front")}
        >
          <ProductImage item={item} />
          <span>
            <ZoomIn size={15} />
            放大包装
          </span>
        </button>
        {item.labelImage && (
          <button
            type="button"
            className="rs-label-button"
            onClick={() => setPicture("label")}
          >
            看瓶身成分表
          </button>
        )}
      </div>
      {picture && (
        <ShopDialog
          title={picture === "front" ? "美国版商品包装" : "原瓶成分表"}
          onClose={() => setPicture("")}
        >
          {item.labelImage && (
            <div className="rs-filters rs-image-tabs">
              <button
                type="button"
                aria-pressed={picture === "front"}
                onClick={() => setPicture("front")}
              >
                正面包装
              </button>
              <button
                type="button"
                aria-pressed={picture === "label"}
                onClick={() => setPicture("label")}
              >
                瓶身成分表
              </button>
            </div>
          )}
          <img
            className="rs-expanded"
            src={
              import.meta.env.BASE_URL +
              "images/" +
              (picture === "front" ? item.image : item.labelImage)
            }
            alt={
              item.brand +
              " " +
              item.name +
              " " +
              (picture === "front" ? item.flavor : "瓶身成分表")
            }
          />
          <p className="rs-caption">
            {item.brand} · {item.flavor} · {item.pack}
          </p>
        </ShopDialog>
      )}
    </>
  );
}

function SupplementTable({ products }) {
  const rows = [
    ...new Set(products.flatMap((p) => p.vitamins.map(([name]) => name))),
  ];
  return (
    <div className="rs-table-scroll">
      <table className="rs-table rs-supplements">
        <caption className="rs-sr">按每片标示量对比补充剂</caption>
        <thead>
          <tr>
            <th scope="col">成分</th>
            {products.map((p) => (
              <th key={p.id} scope="col">
                {products.length === 1 ? "每片含量" : p.shortName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((name) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {products.map((p) => {
                const row = p.vitamins.find(([n]) => n === name);
                return <td key={p.id}>{row ? row[1] + " " + row[2] : "—"}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductComparison({ startGroup, targets, demo }) {
  const { fx } = useExchange();
  const [showVitamins, setVitamins] = useState(startGroup === "肾用维生素");
  const [pair, setPair] = useState(
    startGroup === "浓缩蛋白液"
      ? ["prosource", "nepro"]
      : ["nepro", "novasource"],
  );
  const [supplements, setSupplements] = useState([
    "mason-renal",
    "dialyvite-800",
  ]);
  const options = items.filter(
    (item) => Boolean(item.vitamins) === showVitamins,
  );
  const selection = showVitamins ? supplements : pair;
  const products = selection.map((id) =>
    options.find((item) => item.id === id),
  );
  return (
    <>
      <div className="rs-filters" aria-label="对比类别">
        <button
          type="button"
          aria-pressed={!showVitamins}
          onClick={() => setVitamins(false)}
        >
          蛋白奶和蛋白液
        </button>
        <button
          type="button"
          aria-pressed={showVitamins}
          onClick={() => setVitamins(true)}
        >
          维生素
        </button>
      </div>
      <RateNotice compact />
      <div className="rs-compare-choices">
        {products.map((product, index) => (
          <label key={index}>
            <ProductImage item={product} />
            <select
              aria-label={"选择第" + (index + 1) + "款商品"}
              value={product.id}
              onChange={(event) => {
                const copy = [...selection];
                copy[index] = event.target.value;
                (showVitamins ? setSupplements : setPair)(copy);
              }}
            >
              {options.map((option) => (
                <option
                  key={option.id}
                  disabled={option.id === selection[1 - index]}
                  value={option.id}
                >
                  {option.shortName}
                </option>
              ))}
            </select>
            <span className="rs-compare-price">{retailLabel(product)}</span>
            {fx && (
              <span className="rs-goods-yuan">
                商品约 {yuan(usPrice(product).cents, fx)}
              </span>
            )}
            {usPrice(product).units > 1 && (
              <span className="rs-each">商品{perUnitLabel(product)}</span>
            )}
            <DeliveryCard item={product} />
          </label>
        ))}
      </div>
      {showVitamins ? (
        <>
          <p className="rs-description">
            按每片含量对比。“—”表示标签未单列该项。请先让透析团队核对用药，避免重复补充。
          </p>
          <SupplementTable products={products} />
        </>
      ) : (
        <>
          <p className="rs-description">
            按每盒或每袋对比，请留意容量差异。每日目标来自健康档案。
          </p>
          <NutritionTable products={products} targets={targets} demo={demo} />
        </>
      )}
      <div className="rs-source-links">
        {products.map((item) => (
          <a
            className="rs-source"
            href={item.labelUrl || item.url}
            target="_blank"
            rel="noreferrer"
            key={item.id}
          >
            {item.shortName} 标签 <ExternalLink size={13} />
          </a>
        ))}
      </div>
    </>
  );
}

function readShopProduct() {
  return items.find((item) => location.hash === "#shop/" + item.id)?.id || "";
}

function matches(item, query) {
  const aliases =
    item.kind === "vitamin"
      ? "维他命 维生素"
      : item.group === "肾用营养配方"
        ? "蛋白奶 营养奶 营养饮品"
        : "";
  const index = [
    itemLabel(item),
    item.group,
    aliases,
    item.keywords,
    item.brandZh,
    item.shortName,
    item.vitamins?.map(([name]) => name).join(" "),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((term) => index.includes(term));
}

export default function Shop(props) {
  return (
    <ExchangeProvider>
      <ShopContent {...props} />
    </ExchangeProvider>
  );
}

function ShopContent({ profile, notify, onLog, demo = false }) {
  const { fx } = useExchange();
  const [cart, setCart] = useState(readCart);
  const [readings, setReadings] = useState(readMeasurements);
  function saveMeasurements(next) {
    setReadings(next);
    try {
      if (Object.keys(next).length)
        localStorage.setItem(weightKey, JSON.stringify(next));
      else localStorage.removeItem(weightKey);
    } catch {
      notify?.("重量未能保存到本机，请及时下载清单。");
    }
  }
  const [group, setGroup] = useState(groups[0]);
  const [panel, showPanel] = useState(readShopProduct);
  const [query, setQuery] = useState("");
  const [choices, setChoices] = useState({});
  const visibleFamilies = families
    .filter(([first]) => group === groups[0] || first.group === group)
    .map((family) => ({
      family,
      variants: family.filter((item) => matches(item, query)),
    }))
    .filter(({ variants }) => variants.length);
  function setPanel(next) {
    const hash = items.some((item) => item.id === next)
      ? "#shop/" + next
      : "#shop";
    if (location.hash !== hash && location.hash.startsWith("#shop"))
      window.history.replaceState(window.history.state, "", hash);
    showPanel(next);
  }
  useEffect(() => {
    function syncPanel() {
      showPanel(readShopProduct());
      setLogging(false);
    }
    window.addEventListener("hashchange", syncPanel);
    return () => window.removeEventListener("hashchange", syncPanel);
  }, []);
  const [logging, setLogging] = useState(false);
  const [region, setRegion] = useState("");
  const [history, setHistory] = useState(readInquiries);
  const [service, setService] = useState("checking");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const actionLock = useRef(false);
  const { lines: cartLines, loose } = cartEstimate(cart);
  const cartDelivery = deliveryEstimate(cartLines, readings, region);
  const count = cartLines.reduce((total, line) => total + line.quantity, 0);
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
      if (event.key === cartKey || event.key === weightKey || event.key == null)
        setReadings(readMeasurements());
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
      items: cartLines.map(({ item, quantity }) => ({ id: item.id, quantity })),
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
        saveMeasurements({});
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

  function updateCart(id, value, firstBox) {
    const next = { ...cart };
    if (value > 0) next[id] = Math.min(99, value);
    else delete next[id];
    setCart(next);
    const retained = { ...readings };
    if (value <= 0) delete retained[id];
    if (retained.extra)
      notify?.("清单有变化，外箱已恢复每包 " + defaultBoxLb + " 磅估重。");
    delete retained.extra;
    if (!count && firstBox) retained.extra = firstBox;
    saveMeasurements(retained);
    try {
      localStorage.setItem(cartKey, JSON.stringify(next));
    } catch {
      notify?.("浏览器未保存清单，本次使用中仍可下载。");
    }
  }

  function add(item, value, box) {
    const current = cart[item.id] || 0;
    if (current + value > 99) {
      notify?.("每款最多可加入 99 件，请调整数量。");
      return;
    }
    updateCart(item.id, current + value, box);
    if (count && (box || readings.extra))
      notify?.("已加入清单，合寄外箱按 " + defaultBoxLb + " 磅重新估算。");
    else
      notify?.(`已将 ${value} ${item.packUnit} ${item.shortName} 加入询价清单`);
    setPanel("cart");
  }

  function pickFlavor(item) {
    const family = families.find((options) => options.includes(item));
    setChoices((previous) => ({ ...previous, [family[0].id]: item.id }));
  }

  function openProduct(id) {
    pickFlavor(items.find((item) => item.id === id));
    setLogging(false);
    setPanel(id);
  }

  return (
    <section className="rs-shop">
      <header className="rs-heading">
        <div>
          <div className="rs-title-line">
            <h1>美国营养品代购</h1>
            {publicTrial && <span className="rs-trial-label">手机体验版</span>}
          </div>
          <p>
            {publicTrial
              ? "仅供询价，暂不下单。使用前请咨询透析团队。"
              : "查看原厂营养标签，与透析团队确认后整理询价清单。"}
          </p>
        </div>
        <div className="rs-shop-actions">
          {!publicTrial && (
            <button
              type="button"
              className="rs-outline"
              onClick={() => openOrders("history")}
            >
              <ClipboardList size={17} />
              我的询价
            </button>
          )}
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
      <div className="rs-price-notice">
        <span>美国零售参考价 · {priceDate}</span>
        <span>{shippingNote}</span>
        <span className="rs-route-notice">
          中国大陆包税到家，纸箱和填充物每包按 {defaultBoxLb}{" "}
          磅估重，已计入运费。{serviceNote}
        </span>
      </div>
      <RateNotice />
      <div className="rs-searchbar">
        <label className="rs-search">
          <Search size={18} />
          <input
            aria-label="搜索商品"
            placeholder="搜品牌、商品或口味"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="rs-outline"
          onClick={() => setPanel("compare")}
        >
          <GitCompareArrows size={17} />
          对比营养标签
        </button>
      </div>
      <div className="rs-toolbar">
        <div className="rs-filters" aria-label="商品分类">
          {groups.map((option) => (
            <button
              type="button"
              aria-pressed={group === option}
              key={option}
              onClick={() => {
                setGroup(option);
                setQuery("");
              }}
            >
              {option === "肾用营养配方" ? "蛋白奶与配方" : option}
            </button>
          ))}
        </div>
        <span className="rs-result-count" role="status">
          {visibleFamilies.length} 款 ·{" "}
          {visibleFamilies.reduce(
            (count, row) => count + row.variants.length,
            0,
          )}{" "}
          种规格
        </span>
      </div>
      <div className="rs-grid">
        {visibleFamilies.map(({ family, variants }) => {
          const key = family[0].id;
          const item =
            variants.find((option) => option.id === choices[key]) ||
            variants[0];
          return (
            <ProductCard
              key={key}
              family={family}
              item={item}
              onPick={(option) => {
                if (!matches(option, query)) setQuery("");
                pickFlavor(option);
              }}
              onOpen={() => openProduct(item.id)}
            />
          );
        })}
      </div>
      {!visibleFamilies.length && (
        <div className="rs-empty">
          <p>当前分类下没有找到该商品。</p>
          <button
            type="button"
            className="rs-outline"
            onClick={() => {
              setGroup(groups[0]);
              setQuery("");
            }}
          >
            查看全部商品
          </button>
        </div>
      )}
      <div className="rs-note">
        <ShieldCheck size={21} aria-hidden="true" />
        <p>
          单箱或单瓶按独立包裹估算。多件合寄可在询价清单里一起算，每包只加一次外箱重量。实际费用以打包实称和商家报价为准。
        </p>
      </div>

      {product && !product.vitamins && logging && (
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
        <ProductDetails
          key={product.id}
          product={product}
          profile={profile}
          demo={demo}
          targets={targets}
          openProduct={openProduct}
          add={add}
          onLog={onLog}
          startLog={() => setLogging(true)}
          onClose={() => setPanel("")}
        />
      )}
      {panel === "compare" && (
        <ShopDialog
          key="compare"
          title="营养标签对比"
          onClose={() => setPanel("")}
        >
          <ProductComparison startGroup={group} targets={targets} demo={demo} />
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
          {cartLines.length === 0 ? (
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
                {cartLines.map(({ item, quantity, cents }) => (
                  <div className="rs-cart-row" key={item.id}>
                    <ProductImage item={item} />
                    <div>
                      <small>{item.brand}</small>
                      <strong>{item.name}</strong>
                      <small>
                        {item.flavor} · {item.pack}
                      </small>
                      <div className="rs-line-price">
                        {quantity} {item.packUnit} ·{" "}
                        {isLoose(item) ? "折合约 " : ""}
                        {usd(cents)}
                        {fx && (
                          <span className="rs-approx">
                            {" "}
                            ≈ {yuan(cents, fx)}
                          </span>
                        )}
                      </div>
                      <small className="rs-cart-weight">
                        {validReading(readings[item.id])
                          ? "原包装实称"
                          : "含原包装"}{" "}
                        {pounds(lineWeight(item, quantity, readings).lb)}
                      </small>
                      <Quantity
                        value={quantity}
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
                收货国家或地区（中国大陆可留空）
                <input
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  maxLength={80}
                  placeholder="例如：中国大陆、美国"
                />
              </label>
              <ShippingPanel
                lines={cartLines}
                readings={readings}
                shipment={cartDelivery.shipment}
                onChange={saveMeasurements}
              />
              <div className="rs-cart-delivery">
                <DeliveryBreakdown
                  estimate={cartDelivery}
                  loose={loose}
                  line={cartLines.length === 1 ? cartLines[0] : null}
                />
              </div>
              <div className="rs-note">
                <Package size={20} aria-hidden="true" />
                <p>
                  {publicTrial
                    ? "下载清单包含商品、重量和预估运费。代购费由商家按本单另报，请以商家最终报价为准。"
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
                      downloadInquiry(cart, region, readings, fx);
                      notify?.("已生成询价清单文件");
                    }}
                  >
                    <ArrowDownToLine size={16} />
                    下载清单
                  </button>
                  {!publicTrial && (
                    <button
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
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </ShopDialog>
      )}
    </section>
  );
}

function ProductDetails({
  product,
  profile,
  demo,
  targets,
  openProduct,
  add,
  onLog,
  startLog,
  onClose,
}) {
  const [wholeCase, setWholeCase] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const selected = wholeCase ? caseOption(product) : product;
  const [extra, setExtra] = useState("");
  const estimate = itemDelivery(selected, quantity, { extra });
  const order = {
    wholeCase,
    setWholeCase,
    quantity,
    setQuantity,
    extra,
    setExtra,
    selected,
    estimate,
  };
  return (
    <ShopDialog key={product.id} title="商品与营养标签" onClose={onClose}>
      <div className="rs-summary">
        <ProductGallery item={product} />
        <div>
          <span className="rs-brand">
            {product.brand}
            {product.brandZh && " · " + product.brandZh}
          </span>
          <h3>{product.name}</h3>
          <p>
            {product.flavor} · {product.pack}
          </p>
          <span className="rs-pill">
            {product.vitamins ? product.serving : product.group}
          </span>
          {product.sku && (
            <small className="rs-item-code">货号 {product.sku}</small>
          )}
          {product.upc && (
            <small className="rs-item-code">UPC {product.upc}</small>
          )}
          {publicTrial && <CopyProductLink item={product} />}
        </div>
      </div>
      <FlavorPicker
        family={families.find((f) => f.includes(product))}
        item={product}
        onPick={(option) => {
          if (product.id !== option.id) openProduct(option.id);
        }}
      />
      <PriceTag item={product} order={order} />
      {product.vitamins ? (
        <>
          <div className="rs-note rs-supplement-note">
            <ShieldCheck size={19} />
            <p>{product.note}</p>
          </div>
          <SupplementTable products={[product]} />
        </>
      ) : (
        <NutritionTable products={[product]} targets={targets} demo={demo} />
      )}
      <div className="rs-allergens">
        <div>
          <small>过敏原及配料提示</small>
          <strong>{product.allergens}</strong>
        </div>
        <div>
          <small>{demo ? "示例" : "个人"}档案过敏原备注</small>
          <strong>{profile?.allergies?.trim() || "未填写"}</strong>
        </div>
      </div>
      <p className="rs-body-text">{product.ingredients}</p>
      {!product.vitamins && (
        <p className="rs-body-text">
          {product.note} 请和营养师核对每份含量与个人饮食安排。
        </p>
      )}
      <div className="rs-source-links">
        {product.labelUrl && (
          <a
            className="rs-source"
            href={product.labelUrl}
            target="_blank"
            rel="noreferrer"
          >
            查看原版标签 <ExternalLink size={14} />
          </a>
        )}
        <a
          className="rs-source"
          href={product.url}
          target="_blank"
          rel="noreferrer"
        >
          查看美国原厂资料 <ExternalLink size={14} />
        </a>
      </div>
      {onLog && !product.vitamins && (
        <div className="rs-intake-entry">
          <button className="rs-outline" type="button" onClick={startLog}>
            <CupSoda size={16} />
            记录已饮用量
          </button>
        </div>
      )}
      <InquiryAction product={product} add={add} order={order} />
    </ShopDialog>
  );
}
