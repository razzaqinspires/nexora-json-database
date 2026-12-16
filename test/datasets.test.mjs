import test from "node:test";
import assert from "node:assert/strict";
import { DATASETS, getDataset } from "../src/datasets.mjs";
import { validateDataset } from "../src/engine.mjs";

test("registry contains only known public datasets", () => {
  assert.ok(DATASETS["library-projects"]);
  assert.ok(DATASETS["nexora-configurations"]);
  assert.equal(getDataset("library-projects").path, "data/library/projects.json");
});

test("unknown dataset IDs are rejected", () => {
  assert.throws(() => getDataset("../secrets"), { statusCode: 404 });
});

test("collection schema accepts valid versioned data", async () => {
  const result = await validateDataset("library-projects", {
    version: "1.0.0",
    updated_at: "2026-12-16T00:00:00.000Z",
    items: []
  });
  assert.equal(result.valid, true);
});

test("collection schema rejects invalid semantic versions", async () => {
  const result = await validateDataset("library-projects", {
    version: "latest",
    updated_at: "2026-12-16T00:00:00.000Z",
    items: []
  });
  assert.equal(result.valid, false);
});
