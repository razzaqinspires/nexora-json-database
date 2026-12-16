import "dotenv/config";
import http from "node:http";
import { handleApi } from "./handler.mjs";

const PORT = Number(process.env.PORT || 8787);
const server = http.createServer((req, res) => handleApi(req, res));
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Nexora JSON Database API listening on :${PORT}`);
});
