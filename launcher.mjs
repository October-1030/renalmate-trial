import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const port = Number(process.env.PORT || 5173);
const url = "http://127.0.0.1:" + port;

async function available() {
  try {
    const response = await fetch(url + "/api/status", {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok && (await response.json()).available === true;
  } catch {
    return false;
  }
}

let server;
if (!(await available())) {
  server = spawn(process.execPath, ["server.mjs"], { stdio: "inherit" });
  for (let attempt = 0; attempt < 30 && server.exitCode === null; attempt++) {
    if (await available()) break;
    await wait(150);
  }
}
if (await available()) {
  console.log("肾伴已打开：" + url);
  const opener = spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  opener.on("error", () => console.log("请在浏览器打开 " + url));
  opener.unref();
} else {
  console.error("本机服务未能启动。请检查端口 " + port + " 是否已被占用。");
  server?.kill();
  process.exitCode = 1;
}
