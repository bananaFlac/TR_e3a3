import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const client = join(dist, "client");
const server = join(dist, "server");

await rm(dist, { recursive: true, force: true });
await mkdir(client, { recursive: true });
await mkdir(server, { recursive: true });

const rootEntries = await readdir(root, { withFileTypes: true });
const htmlFiles = rootEntries
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => entry.name);

for (const htmlFile of htmlFiles) {
  await cp(join(root, htmlFile), join(client, htmlFile));
}

for (const directory of ["css", "images", "js"]) {
  await cp(join(root, directory), join(client, directory), { recursive: true });
}

const workerSource = `const securityHeaders = {
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(securityHeaders)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    let response = await env.ASSETS.fetch(request);

    if (response.status === 404) {
      const url = new URL(request.url);
      const finalSegment = url.pathname.split("/").pop() || "";

      if (finalSegment && !finalSegment.includes(".")) {
        url.pathname = \`\${url.pathname}.html\`;
        response = await env.ASSETS.fetch(new Request(url, request));
      }
    }

    return withSecurityHeaders(response);
  }
};
`;

await writeFile(join(server, "index.js"), workerSource, "utf8");

console.log(`Built ${htmlFiles.length} HTML pages and static assets.`);

