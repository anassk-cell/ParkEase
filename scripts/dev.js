import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("Run the ParkEase development runner through `npm run dev`.");
const children = [
  spawn(process.execPath, [npmCli, "run", "dev:api"], { cwd: root, stdio: "inherit" }),
  spawn(process.execPath, [npmCli, "run", "dev:web"], { cwd: root, stdio: "inherit" }),
];
let stopping = false;

function stopChildren(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

for (const child of children) {
  child.on("error", (error) => {
    console.error("Could not start a ParkEase development service:", error);
    stopChildren();
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    if (!stopping && code !== 0) {
      console.error(`A ParkEase development service exited with code ${code}.`);
      process.exitCode = code || 1;
      stopChildren();
    }
  });
}

process.once("SIGINT", () => stopChildren("SIGINT"));
process.once("SIGTERM", () => stopChildren("SIGTERM"));
