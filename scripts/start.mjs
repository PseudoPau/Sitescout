// 生产模式补齐静态资源，使用 Next.js 的 standalone 服务启动。
import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const entry = resolve(".next/standalone/server.js");
if (!existsSync(entry)) throw new Error("请先运行 npm run build");
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });
const args = process.argv.slice(2);
const option = name => { const i=args.indexOf(name); return i<0?undefined:args[i+1]; };
const port = Number(option("--port") || process.env.PORT || 3000);
if (!Number.isInteger(port) || port<1 || port>65535) throw new Error("端口无效");
const child = spawn(process.execPath, [entry], {
  stdio: "inherit", env: { ...process.env, PORT: String(port), HOSTNAME: option("--hostname") || "0.0.0.0" },
});
child.on("error", error => { console.error(error.message); process.exitCode=1; });
child.on("exit", code => { process.exitCode=code ?? 1; });
for (const signal of ["SIGINT","SIGTERM"]) process.on(signal,()=>child.kill(signal));
