const OWNER = "razzaqinspires";
const REPO = "nexora-json-database";
const BRANCH = "main";
const DATASETS = [
  { id: "library-projects", title: "Library projects", path: "data/library/projects.json", group: "LIBRARY" },
  { id: "library-public-members", title: "Public members", path: "data/library/public-members.json", group: "LIBRARY" },
  { id: "library-posts", title: "Public posts", path: "data/library/posts.json", group: "LIBRARY" },
  { id: "nexora-services", title: "Nexora services", path: "data/nexora/services.json", group: "NEXORA" },
  { id: "nexora-configurations", title: "Public configurations", path: "data/nexora/configurations.json", group: "NEXORA" },
  { id: "razzaq-ventures-portfolio", title: "Razzaq Ventures portfolio", path: "data/razzaq-ventures/portfolio.json", group: "VENTURES" }
];
const $ = (id) => document.getElementById(id);
let active = null;
let currentData = null;
let currentSha = null;
let apiBase = "https://nexora-json-database-razzaqinspires-projects.vercel.app/api";
let toastTimer;

function toast(message) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 2600);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function syntaxHighlight(value) {
  const json = escapeHtml(JSON.stringify(value, null, 2));
  return json.replace(/("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"\s*:)|("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")|\b(true|false)\b|\b(null)\b|\b(-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)\b/g,
    (match, key, string, bool, nil, number) => key ? `<span class="key">${key}</span>` : string ? `<span class="string">${string}</span>` : bool ? `<span class="boolean">${bool}</span>` : nil ? `<span class="null">${nil}</span>` : `<span class="number">${number}</span>`);
}
function renderDatasetList(filter = "") {
  const query = filter.toLowerCase();
  const matches = DATASETS.filter((d) => (d.title + d.id + d.path).toLowerCase().includes(query));
  $("dataset-count").textContent = String(matches.length).padStart(2, "0");
  $("dataset-list").innerHTML = matches.map((d) => `<button class="dataset-item ${active?.id === d.id ? "active" : ""}" data-id="${d.id}"><b>${escapeHtml(d.title)}</b><small>${escapeHtml(d.group)} · ${escapeHtml(d.path)}</small></button>`).join("") || '<div class="loading">No matching datasets.</div>';
  $("dataset-list").querySelectorAll("[data-id]").forEach((button) => button.addEventListener("click", () => selectDataset(button.dataset.id)));
}
async function fetchDataset(definition) {
  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${definition.path}?ref=${BRANCH}`;
  const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`GitHub read failed (${response.status}).`);
  const file = await response.json();
  const raw = atob(file.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0));
  return { data: JSON.parse(new TextDecoder().decode(bytes)), sha: file.sha };
}
function showData(definition, result) {
  active = definition;
  currentData = result.data;
  currentSha = result.sha;
  $("active-title").textContent = definition.title;
  $("active-path").textContent = definition.path;
  $("json-view").innerHTML = syntaxHighlight(result.data);
  $("data-badge").textContent = "JSON VALID";
  $("data-badge").className = "pill valid";
  $("updated-at").textContent = "Updated " + (result.data.updated_at || "—");
  $("meta-id").textContent = definition.id;
  $("meta-path").textContent = definition.path;
  $("meta-sha").textContent = result.sha.slice(0, 12) + "…";
  $("meta-items").textContent = Array.isArray(result.data.items) ? result.data.items.length : Object.keys(result.data.settings || {}).length;
  $("edit-btn").disabled = false;
  $("copy-btn").disabled = false;
  renderDatasetList($("dataset-search").value);
}
async function selectDataset(id) {
  const definition = DATASETS.find((item) => item.id === id);
  if (!definition) return;
  $("active-title").textContent = definition.title;
  $("json-view").innerHTML = '<div class="loading">Fetching current revision…</div>';
  $("edit-btn").disabled = true;
  try {
    showData(definition, await fetchDataset(definition));
  } catch (error) {
    $("json-view").innerHTML = `<div class="empty-state"><b>Unable to load dataset</b><span>${escapeHtml(error.message)}</span></div>`;
    toast(error.message);
  }
}
async function loadActivity() {
  try {
    const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/commits?per_page=5`);
    if (!response.ok) throw new Error("History unavailable");
    const commits = await response.json();
    $("activity-list").innerHTML = commits.map((commit) => `<div class="activity"><div><b>${escapeHtml(commit.commit.message.split("\n")[0])}</b><small>${escapeHtml(commit.commit.author?.name || "Contributor")} · ${new Date(commit.commit.author?.date || Date.now()).toLocaleDateString()}</small></div></div>`).join("");
  } catch {
    $("activity-list").innerHTML = '<span class="muted">Commit history unavailable.</span>';
  }
}
async function checkApi() {
  if (!apiBase) {
    $("metric-api").textContent = "NOT SET";
    $("api-status").innerHTML = '<span class="status-dot"></span> API not configured';
    return;
  }
  try {
    const response = await fetch(apiBase.replace(/\/$/, "") + "/health");
    if (!response.ok) throw new Error("API health check failed");
    $("metric-api").textContent = "ONLINE";
    $("api-status").innerHTML = '<span class="status-dot good"></span> API reachable';
  } catch {
    $("metric-api").textContent = "OFFLINE";
    $("api-status").innerHTML = '<span class="status-dot"></span> API unreachable';
  }
}
function validateEditor() {
  try {
    const value = JSON.parse($("json-editor").value);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Root JSON value must be an object.");
    if (typeof value.version !== "string" || !/^\d+\.\d+\.\d+$/.test(value.version)) throw new Error("version must use semantic version format (x.y.z).");
    if (typeof value.updated_at !== "string" || Number.isNaN(Date.parse(value.updated_at))) throw new Error("updated_at must be a valid date-time.");
    if (active.id === "nexora-configurations") {
      if (!value.settings || typeof value.settings !== "object" || Array.isArray(value.settings)) throw new Error("settings must be an object.");
    } else if (!Array.isArray(value.items)) throw new Error("items must be an array.");
    $("editor-error").textContent = "JSON structure check passed. Server will run the authoritative JSON Schema validation.";
    return value;
  } catch (error) {
    $("editor-error").textContent = error.message;
    return null;
  }
}
async function commitDataset() {
  const value = validateEditor();
  if (!value) return;
  if (!apiBase) return $("editor-error").textContent = "Configure the API base URL before committing.";
  const key = $("write-key").value.trim();
  if (!key) return $("editor-error").textContent = "Enter the Nexora write key.";
  if (!confirm(`Commit changes to public dataset "${active.id}"? This will create a GitHub commit.`)) return;
  $("commit-btn").disabled = true;
  $("commit-btn").textContent = "Committing…";
  try {
    value.updated_at = new Date().toISOString();
    const response = await fetch(apiBase.replace(/\/$/, "") + "/v1/datasets/" + encodeURIComponent(active.id), {
      method: "PUT",
      headers: { "content-type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ expectedSha: currentSha, data: value })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Write failed (${response.status}).`);
    $("write-key").value = "";
    $("editor-dialog").close();
    toast("Commit created. Refreshing dataset…");
    await selectDataset(active.id);
  } catch (error) {
    $("editor-error").textContent = error.message;
  } finally {
    $("commit-btn").disabled = false;
    $("commit-btn").textContent = "Validate & commit";
  }
}
$("dataset-search").addEventListener("input", (event) => renderDatasetList(event.target.value));
$("refresh-btn").addEventListener("click", () => active ? selectDataset(active.id) : toast("Select a dataset first."));
$("edit-btn").addEventListener("click", () => {
  if (!active || !currentData) return;
  $("editor-file").textContent = active.path;
  $("json-editor").value = JSON.stringify(currentData, null, 2);
  $("editor-error").textContent = "";
  $("editor-dialog").showModal();
});
$("validate-btn").addEventListener("click", validateEditor);
$("commit-btn").addEventListener("click", commitDataset);
$("copy-btn").addEventListener("click", async () => {
  if (!currentData) return;
  await navigator.clipboard.writeText(JSON.stringify(currentData, null, 2));
  toast("JSON copied to clipboard.");
});
$("save-api").addEventListener("click", () => {
  apiBase = $("api-url").value.trim().replace(/\/$/, "");
  checkApi();
  toast("API endpoint set for this page session.");
});
$("metric-datasets").textContent = DATASETS.length;
$("metric-validation").textContent = "SCHEMA";
$("metric-branch").textContent = BRANCH;
renderDatasetList();
loadActivity();
checkApi();
selectDataset(DATASETS[0].id);
