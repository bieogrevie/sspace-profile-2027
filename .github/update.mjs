import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export function patch(current, body) {
  const changes = JSON.parse(body);
  if (
    !changes ||
    Array.isArray(changes) ||
    typeof changes !== "object" ||
    !Object.keys(changes).length ||
    Object.keys(changes).length > 12
  )
    throw Error("Expected 1–12 text fields");
  for (const [key, value] of Object.entries(changes)) {
    const valid =
      /^(email|phone|location|handle|tagline)$/.test(key) ||
      /^(menu\.([1-9]|1[0-5])|body\.(1|3|4|7|8|9|14|15)|(title|heading|goal)\.[789]|service\.(7\.[12]|[89]\.[123])\.(title|body)|team\.[1-7]\.(title|body)|work\.[1-8])\.(en|id)$/.test(
        key,
      );
    if (!valid) throw Error("Unsupported field");
    if (value === null) {
      delete current[key];
      continue;
    }
    const limit = key.startsWith("body.")
      ? 650
      : key.includes(".body.")
        ? 250
        : 100;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > limit ||
      /[<>\u0000-\u001f]/.test(value)
    )
      throw Error("Invalid plain text");
    if (key === "email" && !/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(value))
      throw Error("Invalid email");
    if (key === "phone" && !/^\+?[0-9 ()-]{7,24}$/.test(value))
      throw Error("Invalid phone");
    current[key] = value.trim();
  }
  return current;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const current = JSON.parse(readFileSync("content.json", "utf8"));
  const body =
    process.env.GITHUB_EVENT_NAME === "workflow_dispatch"
      ? event.inputs.changes
      : event.issue.body;
  const result = patch(current, body);
  writeFileSync("content.json", JSON.stringify(result, null, 2) + "\n");
}
