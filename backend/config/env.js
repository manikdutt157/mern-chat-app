import dotenv from "dotenv";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env from project root regardless of the working directory.
dotenv.config({ path: path.join(__dirname, "../../.env") });
