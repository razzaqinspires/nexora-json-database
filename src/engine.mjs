import { readFile } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { DATASETS, getDataset } from "./datasets.mjs";

const OWNER = process.env.GITHUB_REPOSITORY_OWNER || "razzaqinspires";
const REPO = process.env.GITHUB_REPOSITORY_NAME || "nexora-json-database";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const API = "https://api.github.com";
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

let schemaCache;
async function loadSchemas() {
  if (schemaCache) return schemaCache;
  const [collection, configurations, privateVault] = await Promise.all([
    readFile(new URL("../schemas/collection.schema.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../schemas/configurations.schema.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../schemas/private-vault.schema.json", import.meta.url), "utf8").then(JSON.parse)
  ]);
  schemaCache = {
    collection: ajv.compile(collection),
    configurations: ajv.compile(configurations),
    privateVault: ajv.compile(privateVault)
  };
  return schemaCache;
}

function githubHeaders(token) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json"
  };
}

async function githubRequest(url, options = {}) {
  const token = process.env.GITHUB_TOKEN;
  const method = String(options.method || "GET").toUpperCase();
  if (!token && method !== "GET") {
    const error = new Error("GitHub write storage is not configured.");
    error.statusCode = 503;
    throw error;
  }
  const headers = token ? githubHeaders(token) : {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  const response = await fetch(url, { ...options, headers: { ...headers, ...options.headers } });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = text; }
  if (!response.ok) {
    const error = new Error(body.message || `GitHub API returned ${response.status}`);
    error.statusCode = response.status === 409 || response.status === 422 ? 409 : 502;
    throw error;
  }
  return body;
}

export async function validateDataset(id, value) {
  const definition = getDataset(id);
  const schemas = await loadSchemas();
  const validate = schemas[definition.schema];
  if (!validate) throw new Error(`No schema registered for dataset: ${id}`);
  const valid = validate(value);
  return {
    valid,
    errors: valid ? [] : (validate.errors || []).map(({ instancePath, message, keyword }) => ({ path: instancePath || "/", keyword, message }))
  };
}

export async function readDataset(id) {
  const definition = getDataset(id);
  const url = `${API}/repos/${OWNER}/${REPO}/contents/${definition.path}?ref=${encodeURIComponent(BRANCH)}`;
  const result = await githubRequest(url, { method: "GET" });
  const raw = Buffer.from(result.content || "", "base64").toString("utf8");
  let data;
  try { data = JSON.parse(raw); } catch {
    const error = new Error("Stored dataset contains invalid JSON.");
    error.statusCode = 500;
    throw error;
  }
  return { id, path: definition.path, sha: result.sha || null, data };
}

export async function writeDataset(id, data, expectedSha) {
  const definition = getDataset(id);
  if (typeof expectedSha !== "string" || !expectedSha.trim()) {
    const error = new Error("expectedSha is required to prevent overwriting a newer revision.");
    error.statusCode = 428;
    throw error;
  }
  const validation = await validateDataset(id, data);
  if (!validation.valid) {
    const error = new Error("Dataset validation failed.");
    error.statusCode = 422;
    error.details = validation.errors;
    throw error;
  }
  const url = `${API}/repos/${OWNER}/${REPO}/contents/${definition.path}`;
  const result = await githubRequest(url, {
    method: "PUT",
    body: JSON.stringify({
      message: `data(${id}): update dataset`,
      content: Buffer.from(JSON.stringify(data, null, 2) + "\\n").toString("base64"),
      sha: expectedSha,
      branch: BRANCH
    })
  });
  return { id, path: definition.path, commit: result.commit?.sha, sha: result.content?.sha };
}

export function listDatasets() {
  return Object.entries(DATASETS).map(([id, value]) => ({
    id,
    path: value.path,
    schema: value.schema,
    confidentiality: id === "nexora-private-vault" ? "encrypted-payload-only" : "public"
  }));
}
