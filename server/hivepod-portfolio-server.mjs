import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";

const root = resolve(process.env.PORTFOLIO_DIST ?? "/home/hivepod/projects/kelvinport-dist/dist");
const indexFile = resolve(root, "index.html");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
const isMissingFile = (error) => error?.code === "ENOENT" || error?.code === "ENOTDIR";

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const file = resolve(root, `.${pathname}`);
  const relativeFile = relative(root, file);
  if (relativeFile === ".." || relativeFile.startsWith(`..${sep}`) || isAbsolute(relativeFile)) {
    response.writeHead(403).end();
    return;
  }

  let target = file;
  try {
    const details = await stat(target);
    if (details.isDirectory()) target = resolve(target, "index.html");
    else if (!details.isFile()) throw new Error("Not a regular file");
  } catch (error) {
    if (!isMissingFile(error)) {
      console.error("Could not inspect portfolio asset:", error);
      response.writeHead(500).end();
      return;
    }
    if (extname(pathname)) {
      response.writeHead(404).end();
      return;
    }
    target = indexFile;
  }

  try {
    const content = await readFile(target);
    response.writeHead(200, {
      "Cache-Control": "public, max-age=300",
      "Content-Length": content.length,
      "Content-Type": contentTypes[extname(target).toLowerCase()] ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch (error) {
    if (!isMissingFile(error)) {
      console.error("Could not read portfolio asset:", error);
      response.writeHead(500).end();
      return;
    }
    response.writeHead(404).end();
  }
});

server.listen(Number(process.env.PORTFOLIO_PORT ?? 80), "0.0.0.0");
