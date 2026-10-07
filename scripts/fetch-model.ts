// Downloads the quantized multilingual embedding model into data/local/models, which git ignores.
// pnpm engine fetch-model. Uses curl with resume and retries, because a 118 MB download over
// Node's fetch dropped twice on a flaky link. Pinned to one revision so every build embeds alike.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
export const REVISION = "2c4055b12046f11709e9df2c122e59ffbdc2f900";
const FILES = ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "onnx/model_quantized.onnx"];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const MODEL_DIR = path.join(root, "data/local/models", MODEL);

export function fetchModel(): void {
  for (const f of FILES) {
    const out = path.join(MODEL_DIR, f);
    mkdirSync(path.dirname(out), { recursive: true });
    const url = `https://huggingface.co/${MODEL}/resolve/${REVISION}/${f}`;
    execFileSync("curl", ["-sSL", "--fail", "--retry", "5", "--retry-all-errors", "-C", "-", "-o", out, url], { stdio: "inherit" });
    console.log(`  ${f}  ${(statSync(out).size / 1e6).toFixed(1)} MB`);
  }
}

export const modelPresent = () => FILES.every((f) => existsSync(path.join(MODEL_DIR, f)));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchModel();
  console.log(`${MODEL} ready in data/local/models`);
}
