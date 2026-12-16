import test from "node:test";
import assert from "node:assert/strict";
import { DATASETS, getDataset } from "../src/datasets.mjs";

test("registry contains only known public datasets", () => {
  assert.ok(DATASETS["library-projects"]);
  assert.ok(DATASETS["nexora-configurations"]);
  assert.equal(getDataset("library-projects").path, "data/library/projects.json");
});

test("unknown dataset IDs are rejected", () => {
  assert.throws(() => getDataset("../secrets"), { statusCode: 404 });
});
