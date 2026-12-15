import { copyFile, mkdir } from "node:fs/promises";

const destination = new URL("./dist/", import.meta.url);
await mkdir(destination, { recursive: true });
for (const file of ["index.html", "demo.html", "style.css", "app.js", "rules.js",
  "welkom.js", "welkom-subjects.js", "welkom-subjects.css", "portal.css",
  "reference-status.css", "sankofa-portal.css", "mtbs.css", "mtbs-school.png",
  "portal-icons.css", "portal-icons.woff2", "FONT-AWESOME-LICENSE.txt"]) {
  await copyFile(new URL(file, import.meta.url), new URL(file, destination));
}
