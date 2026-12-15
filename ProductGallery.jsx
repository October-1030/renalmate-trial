import React, { useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Images,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { gallery } from "./catalog.js";
import "./gallery.css";

const base = import.meta.env.BASE_URL + "images/";
const path = (photo) => base + "catalog/" + photo.file;
export const photosFor = (item) => gallery[item.productId ?? item.id];

export function ProductImage({ item, className = "" }) {
  const front = photosFor(item)[0];
  return (
    <div
      className={["rs-image", "rs-" + item.tone, "rs-packshot", className].join(
        " ",
      )}
    >
      <img
        key={front.file}
        data-photo={front.file}
        src={path(front)}
        onError={(e) => {
          const img = e.currentTarget;
          if (img.dataset.photo) {
            delete img.dataset.photo;
            img.src = base + item.image;
          }
        }}
        alt={item.brand + " " + item.name + "，" + item.flavor + "包装"}
      />
    </div>
  );
}

export function PhotoCount({ item }) {
  return (
    <span className="rs-photo-count">
      <Images size={14} aria-hidden="true" />
      {photosFor(item).length} 张
    </span>
  );
}

function Viewer({ item, index, choose }) {
  const photos = photosFor(item);
  const photo = photos[index];
  const stage = useRef(null);
  const start = useRef(null);
  const anchor = useRef([0.5, 0.5]);
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  function change(offset) {
    setScale(1);
    setFailed(false);
    choose((index + offset + photos.length) % photos.length);
  }
  function zoom(next, point) {
    const el = stage.current;
    const [x, y] = point ?? [el.clientWidth / 2, el.clientHeight / 2];
    anchor.current = [
      (el.scrollLeft + x) / el.scrollWidth,
      (el.scrollTop + y) / el.scrollHeight,
    ];
    setScale(next);
  }

  useLayoutEffect(() => {
    const el = stage.current;
    el.scrollLeft = anchor.current[0] * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = anchor.current[1] * el.scrollHeight - el.clientHeight / 2;
  }, [scale, index]);

  function pointerDown(e) {
    if (!e.isPrimary || e.button !== 0) return;
    const el = e.currentTarget;
    start.current = {
      x: e.clientX,
      y: e.clientY,
      top: el.scrollTop,
      left: el.scrollLeft,
    };
    el.setPointerCapture(e.pointerId);
  }
  function pointerMove(e) {
    const origin = start.current;
    if (!origin || !e.isPrimary || scale === 1 || e.pointerType !== "mouse")
      return;
    e.currentTarget.scrollLeft = origin.left + origin.x - e.clientX;
    e.currentTarget.scrollTop = origin.top + origin.y - e.clientY;
  }
  function pointerUp(e) {
    const origin = start.current;
    if (!origin || !e.isPrimary) return;
    start.current = null;
    const dx = e.clientX - origin.x,
      dy = e.clientY - origin.y;
    if (scale === 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      change(dx < 0 ? 1 : -1);
    } else if (Math.hypot(dx, dy) < 8 && !failed) {
      const rect = e.currentTarget.getBoundingClientRect();
      zoom(scale === 1 ? 2 : 1, [e.clientX - rect.left, e.clientY - rect.top]);
    }
  }
  return (
    <div
      className="rs-viewer"
      onKeyDown={(e) => {
        if (scale === 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
          e.preventDefault();
          change(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div className="rs-viewer-caption" aria-live="polite">
        <b>{photo.caption}</b>
        <span>
          {index + 1} / {photos.length}
        </span>
      </div>
      <div
        ref={stage}
        className={"rs-image-stage" + (scale > 1 ? " enlarged" : "")}
        tabIndex={0}
        role="region"
        aria-label="商品大图，可左右切换，放大后可拖动"
        onPointerDown={failed ? undefined : pointerDown}
        onPointerMove={pointerMove}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={pointerUp}
      >
        {failed ? (
          <div className="rs-photo-error">
            高清图暂时无法显示
            <button
              type="button"
              className="rs-outline"
              onClick={() => {
                setAttempt((a) => a + 1);
                setFailed(false);
              }}
            >
              重试
            </button>
          </div>
        ) : (
          <img
            key={photo.file + attempt}
            className="rs-expanded"
            src={path(photo)}
            draggable={false}
            alt={item.shortName + " · " + photo.caption}
            style={{ width: 100 * scale + "%", height: 100 * scale + "%" }}
            onError={() => {
              setScale(1);
              setFailed(true);
            }}
          />
        )}
      </div>
      <div className="rs-photo-tools">
        <button type="button" aria-label="上一张" onClick={() => change(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div>
          <button
            type="button"
            aria-label="缩小图片"
            disabled={scale === 1}
            onClick={() => zoom(scale / 2)}
          >
            <ZoomOut size={18} />
          </button>
          <button type="button" aria-label="还原图片" onClick={() => zoom(1)}>
            {scale}×
          </button>
          <button
            type="button"
            aria-label="放大图片"
            disabled={scale === 4 || failed}
            onClick={() => zoom(scale * 2)}
          >
            <ZoomIn size={18} />
          </button>
        </div>
        <button type="button" aria-label="下一张" onClick={() => change(1)}>
          <ChevronRight size={20} />
        </button>
      </div>
      <p className="rs-photo-hint">
        {scale === 1
          ? "左右滑动切换，点图片可放大"
          : "拖动查看细节，点图片可还原"}
      </p>
      <small className="rs-credit">
        图源 · {photo.credit}　包装以收到的实物为准
      </small>
    </div>
  );
}

export function ProductGallery({ item, Dialog, children }) {
  const [index, choose] = useState(null);
  const photos = photosFor(item);
  return (
    <>
      <div className="rs-summary">
        <div className="rs-gallery">
          <button
            className="rs-enlarge"
            type="button"
            aria-label="放大包装"
            onClick={() => choose(0)}
          >
            <ProductImage item={item} />
            <span>
              <ZoomIn size={15} /> 放大包装
            </span>
          </button>
        </div>
        {children}
      </div>
      <div className="rs-gallery-strip" aria-label="商品相册">
        <div>
          <b>商品图片 · {photos.length} 张</b>
          <span>点图看大图</span>
        </div>
        <div className="rs-thumbs">
          {photos.map(({ file, caption }, i) => (
            <button
              key={file}
              type="button"
              onClick={() => choose(i)}
              aria-label={
                caption === "瓶身成分表" ? "看瓶身成分表" : "查看" + caption
              }
              title={caption}
            >
              <img
                src={path(photos[i])}
                alt=""
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
      </div>
      {index != null && (
        <Dialog
          className="rs-photo-dialog"
          title={item.shortName}
          onClose={() => choose(null)}
        >
          <Viewer item={item} index={index} choose={choose} />
        </Dialog>
      )}
    </>
  );
}
