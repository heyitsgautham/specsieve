import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repo root, from engine/src/node. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
