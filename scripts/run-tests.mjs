// اجرای تست‌های واحد بدون وابستگی جدید: esbuild (همراه vite) + node:test
import { build } from "esbuild";
import { readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const tests = walk("src").filter((f) => f.endsWith(".test.ts"));
const out = ".test-build";
rmSync(out, { recursive: true, force: true });
await build({
  entryPoints: tests,
  bundle: true,
  packages: "external",
  platform: "node",
  format: "esm",
  outdir: out,
  outbase: "src",
  outExtension: { ".js": ".mjs" },
  define: { "import.meta.env": "{}" },
  logLevel: "error",
});
const built = tests.map((f) => join(out, f.replace(/^src\//, "").replace(/\.ts$/, ".mjs")));
const res = spawnSync(process.execPath, ["--test", ...built], { stdio: "inherit" });
rmSync(out, { recursive: true, force: true });
process.exit(res.status ?? 1);
