/**
 * Verifica o ciclo completo de redefinição de senha:
 * recupera → usa o token → login com a senha nova → token antigo deixa de valer.
 *
 * Uso: node server/reset-flow-test.mjs <token-do-console> <email> <nova-senha>
 */
const BASE = process.env.AUTH_URL ?? "http://localhost:8787/api/auth";
const [token, email, newPassword] = process.argv.slice(2);

if (!token || !email || !newPassword) {
  console.error("Uso: node server/reset-flow-test.mjs <token> <email> <nova-senha>");
  process.exit(2);
}

async function call(path, { method = "GET", body, bearer } = {}) {
  const headers = { Accept: "application/json" };
  if (body) headers["Content-Type"] = "application/json";
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const oldLogin = await call("/login", {
  method: "POST",
  body: { email, password: "senha123", remember: true },
});
console.log("login com senha antiga:", oldLogin.status);

const reset = await call("/reset-password", {
  method: "POST",
  body: { token, password: newPassword },
});
console.log("reset:", reset.status, reset.body);

const reuse = await call("/reset-password", {
  method: "POST",
  body: { token, password: newPassword },
});
console.log("reset reutilizado (deve 400):", reuse.status);

const newLogin = await call("/login", {
  method: "POST",
  body: { email, password: newPassword, remember: true },
});
console.log("login com senha nova:", newLogin.status);

const oldPassword = await call("/login", {
  method: "POST",
  body: { email, password: "senha123", remember: true },
});
console.log("login com senha antiga (deve 401):", oldPassword.status);

const oldSession = await call("/session", {
  bearer: oldLogin.body?.session?.token,
});
console.log("sessão antiga revogada (deve 401):", oldSession.status);

const ok =
  reset.status === 200 &&
  reuse.status === 400 &&
  newLogin.status === 200 &&
  oldPassword.status === 401 &&
  oldSession.status === 401;

console.log(ok ? "\n✅ Fluxo de redefinição OK" : "\n❌ Fluxo de redefinição falhou");
process.exit(ok ? 0 : 1);
