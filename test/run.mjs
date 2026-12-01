// Bundles each test file with esbuild (already a dependency through Vite) and runs it with node --test.
import { build } from "esbuild";
import { readdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const dir = mkdtempSync(join(tmpdir(), "journal-test-"));
const files = readdirSync("test").filter((f) => f.endsWith(".test.ts"));
await build({ entryPoints: files.map((f) => join("test", f)), bundle: true, platform: "node", format: "esm", outdir: dir, outExtension: { ".js": ".mjs" }, packages: "bundle", logLevel: "error" });
const res = spawnSync(process.execPath, ["--test", ...files.map((f) => join(dir, f.replace(/\.ts$/, ".mjs")))], { stdio: "inherit" });
process.exit(res.status ?? 1);
