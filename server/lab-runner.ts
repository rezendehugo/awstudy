import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { LabRun } from "../shared/types.ts";
import { ALGORITHM_MODULES } from "./algorithm-catalog.ts";
import { config, labsEnabled } from "./config.ts";

const ROOT = resolve(import.meta.dirname, "..");
const SCRIPT = resolve(ROOT, "python", "labs.py");
const VENV_PYTHON = resolve(ROOT, ".venv", "bin", "python");
const MAX_OUTPUT = 64_000;
const TIMEOUT_MS = 20_000;

const allowed = new Map(ALGORITHM_MODULES.flatMap((module) => module.labs.filter((lab) => lab.available).map((lab) => [lab.id, module.id])));
let activeJobs = 0;

interface PythonResult { status:"passed"|"failed"; metrics:Record<string,number>; assertions:Array<{label:string;passed:boolean}>; output:string; seed:number; runtime:string }

export async function runAlgorithmLab(moduleId: string, labId: string): Promise<LabRun> {
  if (!labsEnabled()) throw new Error("Algorithm labs are disabled in core mode");
  if (activeJobs >= Math.max(1, config.maxLabJobs)) throw new Error("Lab queue is full; try again shortly");
  if (allowed.get(labId) !== moduleId) throw new Error("Lab is not registered for this module");
  activeJobs += 1;
  const started = performance.now();
  const executable = existsSync(VENV_PYTHON) ? VENV_PYTHON : "python3";
  try {
    const result = await execute(executable, labId);
    return { id:crypto.randomUUID(), moduleId, labId, ...result, durationMs:Math.round(performance.now()-started), createdAt:new Date().toISOString() };
  } catch (error) {
    return { id:crypto.randomUUID(), moduleId, labId, status:"error", metrics:{}, assertions:[], output:error instanceof Error?error.message:"Lab execution failed", durationMs:Math.round(performance.now()-started), seed:42, runtime:executable, createdAt:new Date().toISOString() };
  } finally {
    activeJobs -= 1;
  }
}

export function activeLabJobs(): number { return activeJobs; }

function execute(executable: string, labId: string): Promise<PythonResult> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(executable, [SCRIPT, labId], { cwd:ROOT, stdio:["ignore","pipe","pipe"], env:{ PATH:process.env.PATH ?? "", PYTHONHASHSEED:"42" } });
    let stdout=""; let stderr=""; let settled=false;
    const timer=setTimeout(()=>{ child.kill("SIGKILL"); finish(new Error("Lab exceeded the 20 second time limit")); },TIMEOUT_MS);
    function finish(error?:Error){ if(settled)return; settled=true; clearTimeout(timer); if(error)reject(error); }
    child.stdout.on("data",(chunk)=>{stdout+=String(chunk);if(stdout.length>MAX_OUTPUT){child.kill("SIGKILL");finish(new Error("Lab output exceeded the safe limit"));}});
    child.stderr.on("data",(chunk)=>{stderr+=String(chunk).slice(0,MAX_OUTPUT);});
    child.on("error",(error)=>finish(error));
    child.on("close",(code)=>{if(settled)return;clearTimeout(timer);settled=true;if(code!==0)return reject(new Error(stderr||`Lab exited with code ${code}`));try{resolvePromise(JSON.parse(stdout) as PythonResult)}catch{reject(new Error("Lab returned malformed output"));}});
  });
}
