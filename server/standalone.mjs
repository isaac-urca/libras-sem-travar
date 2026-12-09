/**
 * Servidor HTTP dedicado da API (opcional).
 *
 * O fluxo padrão de desenvolvimento usa a API montada no próprio Vite
 * (`npm run dev` → /api/auth e /api/app). Este entrypoint serve a MESMA API
 * numa porta isolada (padrão 8787), reutilizando os mesmos handlers.
 *
 * Uso:  npm run server
 */
import http from "node:http";
import { errorHandler, handle, handleApp } from "./auth-api.mjs";

const PORT = Number(process.env.AUTH_PORT ?? 8787);
const PREFIX = "/api/auth";
const APP_PREFIX = "/api/app";

const routes = {
  [PREFIX]: handle,
  [APP_PREFIX]: handleApp,
};

function notFound(res) {
  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error: { code: "not_found", message: "Rota não encontrada." } }));
}

http
  .createServer((req, res) => {
    const url = req.url ?? "/";
    const prefix = url.startsWith(PREFIX)
      ? PREFIX
      : url.startsWith(APP_PREFIX)
        ? APP_PREFIX
        : null;

    if (!prefix) return notFound(res);

    // O Connect remove o prefixo do mount: replicamos esse comportamento —
    // os handlers recebem a URL relativa ao prefixo deles.
    req.url = url.slice(prefix.length) || "/";
    routes[prefix](req, res).catch((error) =>
      errorHandler(prefix === PREFIX ? "auth" : "app")(error, res),
    );
  })
  .listen(PORT, () => {
    console.info(
      `[api] SQLite em http://localhost:${PORT}${PREFIX} e ${APP_PREFIX}`,
    );
  });

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../dist");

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
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}
