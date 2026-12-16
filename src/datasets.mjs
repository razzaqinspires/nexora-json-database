export const DATASETS = Object.freeze({
  "library-projects": { path: "data/library/projects.json", schema: "collection" },
  "library-public-members": { path: "data/library/public-members.json", schema: "collection" },
  "library-posts": { path: "data/library/posts.json", schema: "collection" },
  "nexora-services": { path: "data/nexora/services.json", schema: "collection" },
  "nexora-configurations": { path: "data/nexora/configurations.json", schema: "configurations" },
  "nexora-private-vault": { path: "data/nexora/private-vault.json", schema: "privateVault" },
  "razzaq-ventures-portfolio": { path: "data/razzaq-ventures/portfolio.json", schema: "collection" }
});

export function getDataset(id) {
  const dataset = DATASETS[id];
  if (!dataset) {
    const error = new Error("Unknown dataset.");
    error.statusCode = 404;
    throw error;
  }
  return dataset;
}
