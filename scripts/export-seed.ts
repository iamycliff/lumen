import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { seedData } from "../src/lib/seed";

const out = join(process.cwd(), "backend/database/seed-data.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(seedData, null, 2));
console.log(`Wrote ${out}`);
