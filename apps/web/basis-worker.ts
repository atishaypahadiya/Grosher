import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// three's KTX2Loader starts the Basis transcoder in a worker made from a blob, and such a worker runs under the
// page's policy, which forbids the Function(...) the transcoder builds code with. So the build ships that worker as
// a file of its own, under the policy _headers gives that file alone. It is made here, from the installed three,
// the same way KTX2Loader.init() makes the blob, so it cannot drift from the version in use.
export const BASIS_WORKER = "basis/ktx2-worker.js";

export async function basisWorker(): Promise<string> {
  const { KTX2Loader } = await import("three/examples/jsm/loaders/KTX2Loader.js");
  const k = KTX2Loader as unknown as Record<"EngineFormat" | "EngineType" | "TranscoderFormat" | "BasisFormat", object> & { BasisWorker: () => void };
  const transcoder = readFileSync(createRequire(import.meta.url).resolve("three/examples/jsm/libs/basis/basis_transcoder.js"), "utf8");
  const fn = k.BasisWorker.toString();
  return [
    "/* constants */",
    "let _EngineFormat = " + JSON.stringify(k.EngineFormat),
    "let _EngineType = " + JSON.stringify(k.EngineType),
    "let _TranscoderFormat = " + JSON.stringify(k.TranscoderFormat),
    "let _BasisFormat = " + JSON.stringify(k.BasisFormat),
    "/* basis_transcoder.js */",
    transcoder,
    "/* worker */",
    fn.substring(fn.indexOf("{") + 1, fn.lastIndexOf("}")),
  ].join("\n");
}

/** The Content-Security-Policy _headers gives every page ("/*") and the transcoder worker alone. */
export function policies(headers: string): { page: string; worker: string } {
  const rules = new Map<string, string>();
  let path = "";
  for (const line of headers.split("\n")) {
    if (/^\S/.test(line) && !line.startsWith("#")) path = line.trim();
    const m = /^\s+Content-Security-Policy:\s*(.+)$/.exec(line);
    if (m && path) rules.set(path, m[1].trim());
  }
  const page = rules.get("/*");
  const worker = rules.get("/" + BASIS_WORKER);
  if (!page || !worker) throw new Error("_headers: a Content-Security-Policy for /* and for /" + BASIS_WORKER + " is expected");
  return { page, worker };
}
