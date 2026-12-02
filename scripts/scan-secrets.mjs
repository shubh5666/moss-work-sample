import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

function valuesFromEnv(text) {
  const result = [];
  for (const name of ["MOSS_PROJECT_ID", "MOSS_PROJECT_KEY"]) {
    const match = text.match(new RegExp(`^${name}=(.*)$`, "m"));
    const value = match?.[1]?.trim().replace(/^(['"])(.*)\1$/, "$2");
    if (value) result.push(value);
  }
  return result;
}

async function filesUnder(path) {
  const entries = await readdir(path, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if ([".git", "node_modules", ".env"].includes(entry.name)) continue;
    const child = join(path, entry.name);
    if (entry.isDirectory()) files.push(...(await filesUnder(child)));
    if (entry.isFile()) files.push(child);
  }
  return files;
}

let secretValues = [];
try {
  secretValues = valuesFromEnv(await readFile(".env", "utf8"));
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

if (secretValues.length === 0) {
  console.log("SECRET_SCAN_SKIPPED_NO_LOCAL_CREDENTIAL_FILE");
  process.exit(0);
}

const leaks = [];
for (const file of await filesUnder(".")) {
  const content = await readFile(file, "utf8");
  if (secretValues.some((value) => content.includes(value))) leaks.push(file);
}

if (leaks.length) {
  console.error(`SECRET_SCAN_FAILED: credential value found in ${leaks.join(", ")}`);
  process.exit(1);
}

console.log("SECRET_SCAN_PASSED");
