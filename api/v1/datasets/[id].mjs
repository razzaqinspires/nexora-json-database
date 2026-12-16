import { handleApi } from "../../../src/handler.mjs";
export default function handler(req, res) {
  const id = String(req.query?.id || "");
  return handleApi(req, res, "/v1/datasets/" + id);
}
