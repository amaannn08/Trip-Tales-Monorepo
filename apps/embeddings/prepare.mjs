import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  readFileSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const files = {
  "model_quantized.onnx":
    "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193",
  "tokenizer.json":
    "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39",
  "config.json":
    "cb99455288675345e1a4f411438d5d0adbba5fbd3a67ea4fb03c015433b996c1",
  "tokenizer_config.json":
    "a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b",
  "special_tokens_map.json":
    "d05497f1da52c5e09554c0cd874037a083e1dc1b9cfd48034d1c717f1afc07a7",
};
const cwd = mkdtempSync(join(tmpdir(), "trip-model-"));
const archive = execFileSync(
  "npm",
  ["pack", "--silent", "--ignore-scripts", "dsh-plugin-discover-model@0.1.0"],
  { cwd, encoding: "utf8" },
).trim();
execFileSync(
  "tar",
  [
    "-xzf",
    archive,
    "--strip-components=1",
    ...Object.keys(files).map((name) => "package/" + name),
  ],
  { cwd },
);
mkdirSync("model/onnx", { recursive: true });
for (const [name, sha] of Object.entries(files)) {
  const path = join(cwd, name);
  const bytes = readFileSync(path);
  if (createHash("sha256").update(bytes).digest("hex") !== sha)
    throw Error("Invalid checksum for " + name);
  writeFileSync(
    join(name.endsWith(".onnx") ? "model/onnx" : "model", name),
    bytes,
  );
  unlinkSync(path);
}
unlinkSync(join(cwd, archive));
rmdirSync(cwd);
