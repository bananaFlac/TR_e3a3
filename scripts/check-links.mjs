import { access, readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const entries = await readdir(root, { withFileTypes: true });
const htmlFiles = entries
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => entry.name);

const failures = [];

for (const htmlFile of htmlFiles) {
  const html = await readFile(join(root, htmlFile), "utf8");
  const references = Array.from(
    html.matchAll(/(?:src|href)="([^"]+)"/g),
    (match) => match[1].split("?")[0]
  );

  for (const reference of references) {
    if (
      !reference ||
      reference.startsWith("#") ||
      reference.startsWith("http://") ||
      reference.startsWith("https://") ||
      reference.startsWith("mailto:")
    ) {
      continue;
    }

    try {
      await access(join(root, reference));
    } catch {
      failures.push(`${htmlFile}: ${reference}`);
    }
  }
}

if (failures.length) {
  console.error(`Missing local references:\n${failures.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Checked local references in ${htmlFiles.length} HTML pages.`);
}
