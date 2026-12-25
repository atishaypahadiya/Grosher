// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { basisWorker, policies } from "../basis-worker.ts";

const headers = readFileSync(resolve(process.cwd(), "public/_headers"), "utf8");

test("the transcoder's worker is three's own, with the transcoder this three ships", async () => {
  const source = await basisWorker();
  const transcoder = readFileSync(resolve(process.cwd(), "../../node_modules/three/examples/jsm/libs/basis/basis_transcoder.js"), "utf8");
  const body = (KTX2Loader as unknown as { BasisWorker: () => void }).BasisWorker.toString();
  expect(source).toContain(transcoder);
  expect(source).toContain(body.substring(body.indexOf("{") + 1, body.lastIndexOf("}")));
});

test("every page keeps a strict policy, and only the worker may build code from strings", () => {
  const { page, worker } = policies(headers);
  expect(page).not.toMatch(/'unsafe-eval'|'unsafe-inline'|blob:|data:|\*/);
  expect(page).toMatch(/script-src 'self'/);
  expect(worker).toMatch(/default-src 'none'/);
  // Pages enforces every policy a response carries, so the worker's rule takes off the one from /* first.
  const rule = headers.slice(headers.indexOf("/basis/ktx2-worker.js"));
  expect(rule).toMatch(/^\/basis\/ktx2-worker\.js\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: /);
});
