/**
 * Teste de fumaça (sem framework) do fluxo de identidade da API SQLite.
 * Uso: node server/smoke-test.mjs  (com o servidor rodando em AUTH_URL)
 */
const BASE = process.env.AUTH_URL ?? "http://localhost:8787/api/auth";

let failures = 0;
const results = [];

function check(name, condition, detail = "") {
  if (condition) {
    results.push(`  ✓ ${name}`);
  } else {
    failures += 1;
    results.push(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function call(path, { method = "GET", body, token } = {}) {
  const headers = { Accept: "application/json" };
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  return { status: response.status, body: payload };
}

const email = `smoke_${Date.now()}@exemplo.com`;
const password = "senha123";

// 1. Cadastro
const register = await call("/register", {
  method: "POST",
  body: { email, password, fullName: "Smoke Test" },
});
check("cadastro retorna 201", register.status === 201, `status ${register.status}`);
check("cadastro devolve usuário", register.body?.user?.email === email);
check("cadastro devolve token de sessão", typeof register.body?.session?.token === "string");
const token = register.body?.session?.token;

// 2. E-mail duplicado
const duplicate = await call("/register", {
  method: "POST",
  body: { email, password, fullName: "Outro" },
});
check("e-mail duplicado retorna 409", duplicate.status === 409, `status ${duplicate.status}`);
check(
  "mensagem de e-mail duplicado",
  duplicate.body?.error?.code === "email_in_use",
  JSON.stringify(duplicate.body),
);

// 3. Senha fraca
const weak = await call("/register", {
  method: "POST",
  body: { email: `weak_${Date.now()}@exemplo.com`, password: "123" },
});
check("senha fraca retorna 422", weak.status === 422, `status ${weak.status}`);
check("código weak_password", weak.body?.error?.code === "weak_password");

// 4. E-mail inválido
const badEmail = await call("/register", {
  method: "POST",
  body: { email: "nao-e-email", password: "senha123" },
});
check("e-mail inválido retorna 422", badEmail.status === 422, `status ${badEmail.status}`);

// 5. Login correto
const login = await call("/login", {
  method: "POST",
  body: { email, password, remember: true },
});
check("login retorna 200", login.status === 200, `status ${login.status}`);
const loginToken = login.body?.session?.token;

// 6. Login errado
const badLogin = await call("/login", {
  method: "POST",
  body: { email, password: "errada", remember: false },
});
check("senha errada retorna 401", badLogin.status === 401, `status ${badLogin.status}`);
check(
  "mensagem de credenciais",
  badLogin.body?.error?.message === "E-mail ou senha incorretos.",
  badLogin.body?.error?.message,
);

// 7. Sessão válida
const session = await call("/session", { token: loginToken });
check("GET /session com token retorna 200", session.status === 200, `status ${session.status}`);
check("session devolve o usuário certo", session.body?.user?.email === email);

// 8. Sessão inválida
const noSession = await call("/session", { token: "token-invalido" });
check("token inválido retorna 401", noSession.status === 401, `status ${noSession.status}`);

// 9. Recuperação de senha (precisa do token emitido no console do servidor)
const forgot = await call("/forgot-password", { method: "POST", body: { email } });
check("recuperação retorna 200", forgot.status === 200, `status ${forgot.status}`);
check("recuperação não vaza existência", forgot.body?.delivered === true);

// 10. Recuperação com e-mail inexistente (mesma resposta)
const forgotUnknown = await call("/forgot-password", {
  method: "POST",
  body: { email: `nope_${Date.now()}@exemplo.com` },
});
check("recuperação de e-mail inexistente retorna 200", forgotUnknown.status === 200);

// 11. Redefinição com token inválido
const badReset = await call("/reset-password", {
  method: "POST",
  body: { token: "invalido", password: "novasenha123" },
});
check("reset com token inválido retorna 400", badReset.status === 400, `status ${badReset.status}`);

// 12. Logout
const logout = await call("/logout", { method: "POST", token: loginToken });
check("logout retorna 200", logout.status === 200, `status ${logout.status}`);
const afterLogout = await call("/session", { token: loginToken });
check("sessão revogada após logout retorna 401", afterLogout.status === 401, `status ${afterLogout.status}`);

// 13. Google modo demonstração
const google = await call("/google", {
  method: "POST",
  body: { credential: "demo-google-account" },
});
check("google demo retorna 200", google.status === 200, `status ${google.status}`);
check("google demo devolve usuário", Boolean(google.body?.user?.email));

// 14. Concorrência leve: 20 chamadas de login em paralelo
const parallel = await Promise.all(
  Array.from({ length: 20 }, () => call("/login", { method: "POST", body: { email, password } })),
);
check("20 logins paralelos retornam 200", parallel.every((r) => r.status === 200));

console.log(results.join("\n"));
console.log(failures === 0 ? "\n✅ Todos os testes passaram" : `\n❌ ${failures} falha(s)`);
void token;
process.exit(failures === 0 ? 0 : 1);
