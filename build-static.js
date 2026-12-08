import { copyFile, mkdir } from "node:fs/promises";

const destination = new URL("./dist/", import.meta.url);
await mkdir(destination, { recursive: true });
for (const file of ["index.html", "style.css", "app.js", "rules.js"]) {
  await copyFile(new URL(file, import.meta.url), new URL(file, destination));
}
