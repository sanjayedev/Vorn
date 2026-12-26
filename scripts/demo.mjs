import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const directory = mkdtempSync(join(tmpdir(), "vorn-interview-"));
const child = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "dev", "--host", "127.0.0.1"], {
    stdio: "inherit",
    env: { ...process.env, VORN_DEMO_MODE: "1", VORN_DB_PATH: join(directory, "demo.sqlite") },
});
const cleanUp = () => rmSync(directory, { recursive: true, force: true });
console.log("VORN interview demo: fresh sample workspace, local access only. Stop the server to discard demo changes.");
for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => { if (child.exitCode === null && child.signalCode === null) child.kill(signal); });
}
child.once("error", error => { console.error(error.message); cleanUp(); process.exitCode = 1; });
child.once("exit", (code, signal) => {
    cleanUp();
    process.exitCode = code ?? (signal === "SIGINT" || signal === "SIGTERM" ? 0 : 1);
});
