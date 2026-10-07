// The embedding model's name as the engine recorded it in match.json.
import { MATCH } from "./engine";

export const MODEL_NAME = MATCH.sample.model.split("/")[1] ?? MATCH.sample.model;
