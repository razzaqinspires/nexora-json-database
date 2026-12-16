import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = process.cwd();
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const schemaDir = path.join(root, "schemas");
const schemaFiles = (await readdir(schemaDir)).filter((f) => f.endsWith(".schema.json"));
const schemas = new Map();
for (const file of schemaFiles) {
  const schema = JSON.parse(await readFile(path.join(schemaDir, file), "utf8"));
  schemas.set(file, schema);
}
const dataFiles = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.name.endsWith(".json")) dataFiles.push(full);
  }
}
await walk(path.join(root, "data"));
let failed = false;
for (const file of dataFiles) {
  const relative = path.relative(root, file).split(path.sep).join("/");
  try {
    const document = JSON.parse(await readFile(file, "utf8"));
    const schemaFile = relative.endsWith("configurations.json")
      ? "configurations.schema.json"
      : relative.endsWith("private-vault.json")
        ? "private-vault.schema.json"
        : "collection.schema.json";
    const schema = schemas.get(schemaFile);
    if (!schema) throw new Error(`Missing schema: ${schemaFile}`);
    const validate = ajv.compile(schema);
    if (!validate(document)) {
      failed = true;
      console.error(`FAIL ${relative}`);
      for (const error of validate.errors ?? []) console.error(`  ${error.instancePath || "/"} ${error.message}`);
    } else console.log(`PASS ${relative}`);
  } catch (error) {
    failed = true;
    console.error(`FAIL ${relative}: ${error.message}`);
  }
}
if (dataFiles.length === 0) {
  console.error("No JSON datasets found.");
  failed = true;
}
if (failed) process.exit(1);
console.log(`Validated ${dataFiles.length} JSON dataset(s).`);
