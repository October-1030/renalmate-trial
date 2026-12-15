import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { RefreshCw } from "lucide-react";
import {
  chinaDate,
  fxSource,
  localRate,
  refreshRate,
  usableRate,
} from "./exchange-rate.js";

const ExchangeContext = createContext(null);
export const useExchange = () => useContext(ExchangeContext);

export function ExchangeProvider({ children }) {
  const [state, setState] = useState(() => ({
    fx: localRate(),
    status: "loading",
  }));
  const [revision, setRevision] = useState(0);
  const current = useRef(state.fx);
  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    let checked = 0;
    async function update() {
      if (running || controller.signal.aborted) return;
      running = true;
      checked = Date.now();
      if (!usableRate(current.current)) current.current = null;
      setState({ fx: current.current, status: "loading" });
      const result = await refreshRate(controller.signal, current.current);
      if (result && !controller.signal.aborted) {
        current.current = result.fx;
        setState(result);
      }
      running = false;
    }
    const resume = () => {
      if (
        document.visibilityState === "visible" &&
        (chinaDate(checked) !== chinaDate() || Date.now() - checked >= 3600000)
      )
        update();
    };
    update();
    const timer = window.setInterval(resume, 60000);
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", update);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [revision]);
  return (
    <ExchangeContext.Provider
      value={{ ...state, refresh: () => setRevision((n) => n + 1) }}
    >
      {children}
    </ExchangeContext.Provider>
  );
}

export function RateNotice({ compact = false }) {
  const { fx, status, refresh } = useExchange();
  const source = fxSource(fx);
  const loading = status === "loading";
  return (
    <div className={"rs-fx" + (compact ? " rs-fx-compact" : "")}>
      <div aria-live="polite">
        {fx ? (
          <>
            <strong>1 美元 ≈ {fx.rate} 元人民币</strong>
            <span>
              {status === "saved"
                ? "未能更新，沿用 "
                : fx.date !== chinaDate()
                  ? "汇率日期 "
                  : ""}
              {fx.date} ·{" "}
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.name}
              </a>
            </span>
          </>
        ) : (
          <strong>
            {loading ? "正在获取人民币汇率…" : "汇率暂不可用，先显示美元价格"}
          </strong>
        )}
        {!compact && fx && <span>人民币仅供参考，以结算汇率为准。</span>}
      </div>
      {(!compact || status === "saved") && (
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="刷新汇率"
        >
          <RefreshCw size={14} aria-hidden="true" />
          {loading ? "更新中" : "刷新汇率"}
        </button>
      )}
    </div>
  );
}
