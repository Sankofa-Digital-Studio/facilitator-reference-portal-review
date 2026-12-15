import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = new Map([
  ["/reference-status.css", ["reference-status.css", "text/css"]],
  ["/sankofa-portal.css", ["sankofa-portal.css", "text/css"]],
  ["/mtbs.css", ["mtbs.css", "text/css"]],
  ["/mtbs-school.png", ["mtbs-school.png", "image/png"]],

  ["/demo.html", ["demo.html", "text/html"]],
  ["/welkom.js", ["welkom.js", "text/javascript"]],
  ["/welkom-subjects.js", ["welkom-subjects.js", "text/javascript"]],
  ["/welkom-subjects.css", ["welkom-subjects.css", "text/css"]],
  ["/portal.css", ["portal.css", "text/css"]],
  ["/portal-icons.css", ["portal-icons.css", "text/css"]],
  ["/portal-icons.woff2", ["portal-icons.woff2", "font/woff2"]],

  ["/", ["index.html", "text/html"]], ["/style.css", ["style.css", "text/css"]],
  ["/app.js", ["app.js", "text/javascript"]], ["/rules.js", ["rules.js", "text/javascript"]],
]);
createServer(async (request, response) => {
  const file = files.get(request.url);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, {
      "Content-Type": file[1],
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    }).end(body);
  } catch {
    response.writeHead(500).end();
  }
}).listen(Number(process.env.PORTAL_PORT || 4173), "127.0.0.1");
