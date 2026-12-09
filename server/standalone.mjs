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
