import path from "path";
import { fileURLToPath } from "url";
import { DATA_DIR } from "./config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const serverRoot = path.resolve(__dirname, "../..");
export const dataRoot = path.resolve(serverRoot, DATA_DIR);
export const runsRoot = path.join(dataRoot, "runs");
export const audioRoot = path.join(dataRoot, "audio");
