/**
 * Contexto de autorização + execução segura de queries (o "RLS" do SQLite).
 *
 * Como o SQLite não tem Row Level Security, cada operação privilegiada roda
 * dentro de `withAuthContext()`, que:
 *   1. abre uma transação IMMEDIATE;
 *   2. carrega a identidade em `ctx` (temp table lida pelas views v_*);
 *   3. executa o callback;
 *   4. faz COMMIT (ou ROLLBACK em erro) e zera `ctx`.
 *
 * Como as views `v_*` fazem INNER JOIN com `ctx` (uma única linha), toda query
 * que não passar por este wrapper devolve zero linhas / falha — o acesso é
 * deny-by-default.
 */
import { AuthError } from "./auth-service.mjs";

const NOW_SQL = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

export const AccessErrors = {
  unauthenticated: () =>
    new AuthError("unauthorized", 401, "Sua sessão expirou. Entre novamente."),
  forbidden: (message = "Você não tem permissão para executar esta ação.") =>
    new AuthError("forbidden", 403, message),
  not_found: (message = "Registro não encontrado.") =>
    new AuthError("not_found", 404, message),
  invalid_payload: (message = "Dados inválidos.") =>
    new AuthError("invalid_payload", 400, message),
  conflict: (message = "Registro já existe.") =>
    new AuthError("conflict", 409, message),
};

export function isNow() {
  return NOW_SQL;
}

/**
 * Variante de `withAuthContext` para operações internas do sistema (seed,
 * CLI de administração). A identidade gravada em `ctx` é `system` com
 * `is_admin = 1`, então as views liberam conteúdo e perfis.
 */
export function withSystemContext(connection, callback) {
  connection.exec("BEGIN IMMEDIATE;");
  try {
    connection.prepare("DELETE FROM temp.ctx;").run();
    connection.exec(
      "INSERT INTO temp.ctx (user_id, is_admin, is_authenticated) VALUES ('system', 1, 1);",
    );
    const result = callback(connection);
    connection.exec("COMMIT;");
    return result;
  } catch (error) {
    try {
      connection.exec("ROLLBACK;");
    } catch {
      /* transação já encerrada */
    }
    throw error;
  } finally {
    resetContext(connection);
  }
}

function resetContext(connection) {
  connection.exec("DELETE FROM temp.ctx;");
  connection.exec(
    "INSERT INTO temp.ctx (user_id, is_admin, is_authenticated) VALUES (NULL, 0, 0);",
  );
}

/**
 * Executa `callback(connection)` com a identidade autenticada ativa.
 *
 * A identidade vem SEMPRE da sessão validada no servidor — nunca do cliente.
 * Aceita `{ user: { id, role } }` (sessão completa) ou `{ user_id }`; neste
 * caso o papel é lido de `profiles.role` dentro da própria transação.
 *
 * @param {{ user_id: string } | { user: { id: string, role?: string } } | null} auth
 * @param {(connection: import('node:sqlite').DatabaseSync) => any} callback
 */
export function withAuthContext(connection, auth, callback) {
  const userId = auth?.user?.id ?? auth?.user_id ?? null;
  if (!userId) throw AccessErrors.unauthenticated();

  connection.exec("BEGIN IMMEDIATE;");
  try {
    connection.prepare("DELETE FROM temp.ctx;").run();
    const profile = connection
      .prepare("SELECT role FROM profiles WHERE id = ?")
      .get(userId);
    if (!profile) {
      // Sessão válida sem perfil: nega tudo e encerra.
      throw AccessErrors.forbidden("Perfil do usuário não encontrado.");
    }
    const role = auth?.user?.role ?? profile.role;
    connection
      .prepare(
        `INSERT INTO temp.ctx (user_id, is_admin, is_authenticated)
         VALUES (?, ?, 1)`,
      )
      .run(userId, role === "admin" ? 1 : 0);

    const result = callback(connection);
    connection.exec("COMMIT;");
    return result;
  } catch (error) {
    try {
      connection.exec("ROLLBACK;");
    } catch {
      /* transação já encerrada */
    }
    throw error;
  } finally {
    // A identidade é limpa fora da transação: COMMIT/ROLLBACK encerram a
    // escrita, então qualquer query órfã posterior já vê ctx vazio.
    resetContext(connection);
  }
}
