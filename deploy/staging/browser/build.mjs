import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import chromium, { inflate } from "@sparticuz/chromium";

const project = fileURLToPath(new URL("../../../", import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), "sureay-staging-chromium-"));
process.env.TMPDIR = scratch;
try {
  const executable = await chromium.executablePath();
  const env = { ...process.env, PUPPETEER_EXECUTABLE_PATH: executable };
  let probe = spawnSync(executable, ["--version"], { env, encoding: "utf8" });
  if (probe.status !== 0 && probe.stderr?.includes("error while loading shared libraries")) {
    // Minimal Linux images may lack NSS. The pinned browser package ships its matching libraries.
    const archive = new URL("../../bin/al2023.tar.br", import.meta.resolve("@sparticuz/chromium"));
    const dir = await inflate(fileURLToPath(archive));
    env.LD_LIBRARY_PATH = [join(dir, "lib"), env.LD_LIBRARY_PATH].filter(Boolean).join(delimiter);
    probe = spawnSync(executable, ["--version"], { env, encoding: "utf8" });
  }
  if (probe.status !== 0) throw probe.error ?? new Error(probe.stderr || "Chromium failed to start");
  console.log(probe.stdout.trim());
  const build = spawnSync("pnpm", ["run", "build:staging"], { cwd: project, env, stdio: "inherit" });
  if (build.error) throw build.error;
  process.exitCode = build.status ?? 1;
} finally {
  await rm(scratch, { recursive: true, force: true });
}
