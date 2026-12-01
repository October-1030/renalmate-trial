import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { RequestError, submitInquiry, viewInquiry } from "./inquiry-store.mjs";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const host = "127.0.0.1";
const port = Number(process.env.PORT || 5173);
const maxBytes = 8 * 1024;
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  if (
    req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    throw new RequestError(415, "询价请以 JSON 格式提交。");
  }
  if (Number(req.headers["content-length"]) > maxBytes)
    throw new RequestError(413, "询价内容超过 8 KB。");
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBytes) throw new RequestError(413, "询价内容超过 8 KB。");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
    );
  } catch {
    throw new RequestError(400, "询价 JSON 内容无效。");
  }
}

function withinDist(root, file) {
  const relative = path.relative(root, file);
  return (
    relative &&
    !relative.startsWith(".." + path.sep) &&
    relative !== ".." &&
    !path.isAbsolute(relative)
  );
}

async function staticFile(req, res, pathname) {
  if (!["GET", "HEAD"].includes(req.method))
    throw new RequestError(405, "此地址仅提供文件读取。");
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    throw new RequestError(400, "路径编码无效。");
  }
  if (
    /[\\:\u0000-\u001f]/.test(decoded) ||
    decoded.split("/").some((part) => part.startsWith("."))
  ) {
    throw new RequestError(404, "找不到此文件。");
  }
  const requested = decoded === "/" ? "index.html" : decoded.slice(1);
  let file, info;
  try {
    const root = await realpath(dist);
    file = await realpath(path.join(root, requested));
    if (!withinDist(root, file)) throw new RequestError(404, "找不到此文件。");
    info = await stat(file);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR")
      throw new RequestError(404, "找不到页面或文件，请先运行 npm run build。");
    throw error;
  }
  if (!info.isFile()) throw new RequestError(404, "找不到此文件。");
  res.writeHead(200, {
    "Content-Type":
      contentTypes[path.extname(file).toLowerCase()] ||
      "application/octet-stream",
    "Content-Length": info.size,
    "Cache-Control": "no-cache",
  });
  if (req.method === "HEAD") res.end();
  else await pipeline(createReadStream(file), res);
}

async function handle(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const authority = req.headers.host || "";
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(authority))
    throw new RequestError(403, "仅接受本机地址。");
  if (!req.url?.startsWith("/") || req.url.startsWith("//"))
    throw new RequestError(400, "地址无效。");
  const { pathname } = new URL(req.url, "http://" + authority);
  if (!pathname.startsWith("/api/") && pathname !== "/api")
    return staticFile(req, res, pathname);
  if (
    (req.headers.origin && req.headers.origin !== "http://" + authority) ||
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    throw new RequestError(403, "请从本机应用访问询价服务。");
  }
  if (pathname === "/api/status" && req.method === "GET")
    return json(res, 200, { available: true });
  if (pathname === "/api/inquiries" && req.method === "POST") {
    const { created, record } = await submitInquiry(await readJson(req));
    return json(res, created ? 201 : 200, record);
  }
  const lookup = /^\/api\/inquiries\/([a-f0-9]{32})$/.exec(pathname);
  if (lookup && req.method === "GET") {
    const bearer = /^Bearer ([\da-f-]+)$/i.exec(
      req.headers.authorization || "",
    );
    return json(res, 200, await viewInquiry(lookup[1], bearer?.[1]));
  }
  throw new RequestError(404, "未找到此接口。");
}

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error("PORT 必须是 0 至 65535 的整数。");
  process.exit(1);
}
const server = createServer(
  { maxHeaderSize: 16384, requestTimeout: 15000, headersTimeout: 10000 },
  (req, res) => {
    handle(req, res).catch((error) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      const status = error instanceof RequestError ? error.status : 500;
      if (!req.complete) {
        res.setHeader("Connection", "close");
        req.resume();
      }
      if (status === 500)
        console.error("询价服务读写失败：", error.code || error.name);
      json(res, status, {
        error:
          status === 500
            ? "本机服务暂时无法完成读写，请确认数据目录可用并重试。"
            : error.message,
      });
    });
  },
);
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? "端口已占用。请关闭该端口上的预览，或通过 PORT 设置其他端口。"
      : "服务启动失败：" + error.message,
  );
  process.exitCode = 1;
});
server.listen(port, host, () =>
  console.log(
    "肾伴本机服务已启动：http://" + host + ":" + server.address().port,
  ),
);
