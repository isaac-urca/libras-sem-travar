/**
 * Servidor HTTP dedicado: API (/api/auth, /api/app) + front-end estático (dist/).
 *
 * Uso:  npm run server
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorHandler, handle, handleApp } from "./auth-api.mjs";
import { handleAdmin } from "./admin-api.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../dist");

const PORT = Number(process.env.PORT ?? process.env.AUTH_PORT ?? 8787);
const PREFIX = "/api/auth";
const APP_PREFIX = "/api/app";
const ADMIN_PREFIX = "/api/admin";

const routes = {
  [PREFIX]: handle,
  [APP_PREFIX]: handleApp,
  [ADMIN_PREFIX]: handleAdmin,
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function notFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(
    JSON.stringify({
      error: { code: "not_found", message: "Rota não encontrada." },
    }),
  );
}

function matchPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function serveDist(req, res) {
  const pathname = new URL(req.url || "/", "http://localhost").pathname;
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  let filePath = path.resolve(distDir, rel);

  if (!filePath.startsWith(distDir + path.sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    if (path.extname(pathname)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    filePath = path.join(distDir, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
  });
  fs.createReadStream(filePath).pipe(res);
}

http
  .createServer((req, res) => {
    const url = req.url ?? "/";
    const pathname = new URL(url, "http://localhost").pathname;
    const prefix = matchPrefix(pathname, PREFIX)
      ? PREFIX
      : matchPrefix(pathname, APP_PREFIX)
        ? APP_PREFIX
        : url.startsWith(ADMIN_PREFIX)
          ? ADMIN_PREFIX
          : null;

    if (!prefix) {
      if (pathname.startsWith("/api/")) return notFound(res);
      serveDist(req, res);
      return;
    }

    // O Connect remove o prefixo do mount: replicamos esse comportamento —
    // os handlers recebem a URL relativa ao prefixo deles.
    req.url = url.slice(prefix.length) || "/";
    routes[prefix](req, res).catch((error) =>
      errorHandler(prefix === ADMIN_PREFIX ? "admin" : prefix === PREFIX ? "auth" : "app")(
        error,
        res,
      ),
    );
  })
  .listen(PORT, "0.0.0.0", () => {
    console.info(
      `[api] SQLite em http://localhost:${PORT}${PREFIX}, ${APP_PREFIX} e ${ADMIN_PREFIX}`,
    );
  });
