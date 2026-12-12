import React, { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, Square, Volume2 } from "lucide-react";
import { asDay } from "./schedule";

// Only accept an unambiguous, whole number of millilitres. The patient confirms it before saving.
export function readMillilitres(phrase) {
  const words = phrase
    .trim()
    .replace(/[，。！？\s]/g, "")
    .replace(/^(我)?(刚才|今天)?(喝了|喝水|喝|记水|记录)?/, "")
    .replace(/(毫升|ml)(的水|水)?$/i, "")
    .replaceAll("两", "二");
  if (/^\d{1,4}$/.test(words)) return Number(words);
  if (
    !/^(?:[一二三四五六七八九]千)?(?:零?[一二三四五六七八九]百)?(?:零?[一二三四五六七八九]?十)?(?:零?[一二三四五六七八九])?$/.test(
      words,
    )
  )
    return 0;
  if (/[百千][一二三四五六七八九]$/.test(words)) return 0;
  let amount = 0,
    digit = 0;
  for (const char of words) {
    const unit = { 千: 1000, 百: 100, 十: 10 }[char];
    if (unit) {
      amount += (digit || 1) * unit;
      digit = 0;
    } else digit = "零一二三四五六七八九".indexOf(char);
  }
  return amount + digit;
}

export function VoiceWater({ onAdd, onClose }) {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [listening, setListening] = useState(false);
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("");
  const recognizer = useRef(null);
  useEffect(
    () => () => {
      recognizer.current?.abort();
    },
    [],
  );
  function listen() {
    if (listening) {
      recognizer.current?.stop();
      return;
    }
    setAmount("");
    setStatus("");
    try {
      const speech = new Speech();
      recognizer.current = speech;
      speech.lang = "zh-CN";
      speech.onstart = () => setListening(true);
      speech.onresult = (event) => {
        const phrase = event.results[0][0].transcript;
        const quantity = readMillilitres(phrase);
        setAmount(quantity ? String(quantity) : "");
        setStatus(
          quantity
            ? "请核对识别出的毫升数。"
            : "没有识别出明确的毫升数，请重说或手动填写。",
        );
      };
      speech.onerror = () =>
        setStatus("本次语音输入未成功，请重试或手动填写。");
      speech.onend = () => setListening(false);
      speech.start();
    } catch {
      setListening(false);
      setStatus("此浏览器暂时无法进行语音输入，可以直接填写。");
    }
  }
  return (
    <form
      className="voice-water"
      onSubmit={(event) => {
        event.preventDefault();
        if (Number(amount) > 0 && !listening) {
          onClose();
          onAdd({ type: "fluid", name: "饮用水", fluid: Number(amount) });
        }
      }}
    >
      <p className="dialog-copy">
        {Speech
          ? "只说饮水量，例如“一百五十毫升”。点击开始后，浏览器可能通过在线语音服务识别声音。"
          : "此浏览器不支持直接识别语音。可使用手机键盘输入饮水量。"}
      </p>
      {Speech && (
        <button type="button" className="voice-start" onClick={listen}>
          {listening ? <AudioLines /> : <Mic />}
          {listening ? "正在听，点此结束" : "开始语音输入"}
        </button>
      )}
      <p role="status">{status}</p>
      <label>
        饮水量（mL）
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max="9999"
          step="1"
          value={amount}
          required
          onChange={(e) => setAmount(e.target.value)}
          placeholder="输入或核对毫升数"
        />
      </label>
      <button
        type="submit"
        disabled={listening || !Number(amount)}
        className="primary-button"
      >
        确认记录饮用水
      </button>
    </form>
  );
}

export function SpeechControls({ totals, next, demo, onVoice, notify }) {
  const [speaking, setSpeaking] = useState(false);
  const engine = window.speechSynthesis;
  useEffect(
    () => () => {
      engine?.cancel();
    },
    [engine, demo],
  );
  function read() {
    if (speaking) {
      engine.cancel();
      setSpeaking(false);
      return;
    }
    const text = [
      demo ? "以下是示例档案。" : "今天的记录。",
      totals.fluid === null
        ? "今天还没有记录液体。"
        : "已记录液体" + Number(totals.fluid.toFixed(1)) + "毫升。",
      totals.protein === null
        ? ""
        : "已记录蛋白质" + Number(totals.protein.toFixed(1)) + "克。",
      next
        ? "透析安排在" +
          asDay(next.date).toLocaleDateString("zh-CN", {
            month: "long",
            day: "numeric",
          }) +
          (next.time ? next.time.replace(":", "点") + "分" : "") +
          "。"
        : "还没有下次透析安排。",
    ].join("");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-CN";
    utterance.rate = 0.9;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (e) => {
      setSpeaking(false);
      if (!["canceled", "interrupted"].includes(e.error))
        notify("系统朗读暂不可用，请检查中文语音设置");
    };
    engine.cancel();
    engine.speak(utterance);
    setSpeaking(true);
  }
  return (
    <div className="speech-controls">
      {engine && window.SpeechSynthesisUtterance && (
        <button onClick={read}>
          {speaking ? <Square size={17} /> : <Volume2 size={19} />}
          {speaking ? "停止朗读" : "朗读今日"}
        </button>
      )}
      <button
        onClick={() => {
          engine?.cancel();
          setSpeaking(false);
          onVoice();
        }}
      >
        <Mic size={18} />
        {window.SpeechRecognition || window.webkitSpeechRecognition
          ? "语音记水"
          : "手动记水"}
      </button>
    </div>
  );
}
