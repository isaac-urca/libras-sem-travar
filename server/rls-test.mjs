/**
 * Testes do schema de conteúdo + policies ("RLS") + seed.
 *
 * Uso: node server/rls-test.mjs
 * Roda contra um banco em memória — não toca o data/libras-sem-travar.db.
 */
import { createContentDatabase } from "./schema.mjs";
import { withAuthContext, withSystemContext } from "./security.mjs";
import { seedContent } from "./seed.mjs";
import assert from "node:assert/strict";

const db = createContentDatabase(":memory:");

let passed = 0;
const lines = [];
function test(name, fn) {
  try {
    fn();
    passed += 1;
    lines.push(`  ✓ ${name}`);
  } catch (error) {
    lines.push(`  ✗ ${name} — ${error.message}`);
    process.exitCode = 1;
  }
}

function createUser(id, email, name, role = "user") {
  db.prepare(
    `INSERT INTO users (id, email, full_name, provider) VALUES (?, ?, ?, 'password')`,
  ).run(id, email, name);
  // O perfil é criado pelo trigger trg_users_profile_insert; aqui só ajustamos o papel.
  if (role !== "user") {
    db.prepare(`UPDATE profiles SET role = ? WHERE id = ?`).run(role, id);
  }
}

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const ADMIN = "33333333-3333-4333-8333-333333333333";

createUser(ALICE, "alice@exemplo.com", "Alice");
createUser(BOB, "bob@exemplo.com", "Bob");
createUser(ADMIN, "admin@exemplo.com", "Admin", "admin");

/* ---------------- Seed ---------------- */

const summary = seedContent(db);
test("seed cria 7 missões", () => assert.equal(summary.missions, 7));
test("seed cria sinais dos 7 dias", () => assert.equal(summary.signs, 36));
test("seed não duplica ao rodar de novo", () => {
  seedContent(db);
  const total = db.prepare("SELECT COUNT(*) AS c FROM missions").get().c;
  assert.equal(total, 7);
});

/* ---------------- Estrutura / constraints ---------------- */

test("day_number é único", () => {
  assert.throws(() =>
    db
      .prepare(
        `INSERT INTO missions (id, day_number, title, subtitle, objective, order_index)
         VALUES ('x', 1, 'dup', '', '', 9)`,
      )
      .run(),
  );
});

test("FK de mission_signs exige missão existente", () => {
  assert.throws(() =>
    db
      .prepare(
        `INSERT INTO mission_signs (id, mission_id, name, video_url, order_index)
         VALUES ('s-x', 'nao-existe', 'x', 'https://x.mp4', 1)`,
      )
      .run(),
  );
});

test("status inválido é rejeitado", () => {
  const mission = db.prepare("SELECT id FROM missions WHERE day_number = 1").get();
  assert.throws(() =>
    db
      .prepare(
        `INSERT INTO user_mission_progress (id, user_id, mission_id, status)
         VALUES ('p-x', ?, ?, 'done')`,
      )
      .run(ALICE, mission.id),
  );
});

test("completed exige completed_at", () => {
  const mission = db.prepare("SELECT id FROM missions WHERE day_number = 1").get();
  assert.throws(() =>
    db
      .prepare(
        `INSERT INTO user_mission_progress (id, user_id, mission_id, status)
         VALUES ('p-y', ?, ?, 'completed')`,
      )
      .run(ALICE, mission.id),
  );
});

test("ON DELETE CASCADE remove sinais junto com a missão", () => {
  withSystemContext(db, (conn) => {
    // Isola o teste da missão do seed: remove o dia 7 e usa uma missão própria.
    conn.prepare("DELETE FROM missions WHERE day_number = 7").run();
    conn
      .prepare(
        `INSERT INTO missions (id, day_number, title, subtitle, objective, order_index)
         VALUES ('m-cascade', 7, 'tmp', '', '', 99)`,
      )
      .run();
    conn
      .prepare(
        `INSERT INTO mission_signs (id, mission_id, name, video_url, order_index)
         VALUES ('s-cascade', 'm-cascade', 'tmp', 'https://x.mp4', 1)`,
      )
      .run();
    conn.prepare("DELETE FROM missions WHERE id = 'm-cascade'").run();
    assert.equal(
      conn.prepare("SELECT COUNT(*) AS c FROM mission_signs WHERE id = 's-cascade'").get().c,
      0,
    );
  });

  // Restaura o dia 7 do seed (idempotente por day_number/slug).
  seedContent(db);
  assert.ok(db.prepare("SELECT id FROM missions WHERE day_number = 7").get());
});

test("excluir o usuário remove perfil, progresso e favoritos", () => {
  const before = db.prepare("SELECT COUNT(*) AS c FROM profiles WHERE id = ?").get(ALICE).c;
  assert.equal(before, 1);
  db.prepare("DELETE FROM users WHERE id = ?").run(ALICE);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM profiles WHERE id = ?").get(ALICE).c, 0);
  assert.equal(
    db.prepare("SELECT COUNT(*) AS c FROM user_mission_progress WHERE user_id = ?").get(ALICE).c,
    0,
  );
  assert.equal(
    db.prepare("SELECT COUNT(*) AS c FROM user_saved_signs WHERE user_id = ?").get(ALICE).c,
    0,
  );
  // Recria para os testes seguintes.
  createUser(ALICE, "alice@exemplo.com", "Alice");
});

test("perfil é criado automaticamente com o usuário (trigger)", () => {
  db.prepare(
    `INSERT INTO users (id, email, full_name, provider) VALUES ('auto-user', 'auto@exemplo.com', 'Auto', 'password')`,
  ).run();
  const profile = db.prepare("SELECT * FROM profiles WHERE id = 'auto-user'").get();
  assert.ok(profile);
  assert.equal(profile.full_name, "Auto");
  assert.equal(profile.role, "user");
  assert.equal(profile.current_day, 1);
});

/* ---------------- RLS: conteúdo ---------------- */

test("sem sessão, views de conteúdo não retornam linhas", () => {
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM v_missions").get().c, 0);
});

test("missão despublicada não aparece para aluno", () => {
  const mission = db.prepare("SELECT id FROM missions WHERE day_number = 3").get();
  db.prepare("UPDATE missions SET is_published = 0 WHERE id = ?").run(mission.id);
  try {
    const total = withAuthContext(db, { user_id: ALICE }, (conn) =>
      conn.prepare("SELECT COUNT(*) AS c FROM v_missions").get().c,
    );
    assert.equal(total, 6);
    const adminTotal = withAuthContext(
      db,
      { user: { id: ADMIN, role: "admin" } },
      (conn) => conn.prepare("SELECT COUNT(*) AS c FROM v_missions").get().c,
    );
    assert.equal(adminTotal, 7);
  } finally {
    db.prepare("UPDATE missions SET is_published = 1 WHERE id = ?").run(mission.id);
  }
});

/* ---------------- RLS: perfis ---------------- */

test("aluno vê apenas o próprio perfil; admin vê todos", () => {
  const mine = withAuthContext(db, { user_id: ALICE }, (conn) =>
    conn.prepare("SELECT id FROM v_profiles").all(),
  );
  assert.equal(mine.length, 1);
  assert.equal(mine[0].id, ALICE);

  const all = withAuthContext(db, { user: { id: ADMIN, role: "admin" } }, (conn) =>
    conn.prepare("SELECT id FROM v_profiles").all(),
  );
  const total = db.prepare("SELECT COUNT(*) AS c FROM profiles").get().c;
  assert.equal(all.length, total);
});

test("aluno atualiza seus campos mas não pode mudar role", () => {
  withAuthContext(db, { user_id: ALICE }, (conn) => {
    conn
      .prepare(
        "UPDATE v_profiles_updatable SET full_name = ?, current_day = ? WHERE id = ?",
      )
      .run("Alice Silva", 3, ALICE);
  });
  const row = db.prepare("SELECT full_name, current_day FROM profiles WHERE id = ?").get(ALICE);
  assert.equal(row.full_name, "Alice Silva");
  assert.equal(row.current_day, 3);

  assert.throws(
    () =>
      withAuthContext(db, { user_id: ALICE }, (conn) => {
        conn
          .prepare("UPDATE v_profiles_updatable SET role = 'admin' WHERE id = ?")
          .run(ALICE);
      }),
    /forbidden/,
  );
  assert.equal(db.prepare("SELECT role FROM profiles WHERE id = ?").get(ALICE).role, "user");
});

test("aluno não consegue atualizar perfil de outro usuário", () => {
  withAuthContext(db, { user_id: ALICE }, (conn) => {
    const result = conn
      .prepare("UPDATE v_profiles_updatable SET full_name = 'hack' WHERE id = ?")
      .run(BOB);
    assert.equal(result.changes, 0);
  });
  assert.equal(db.prepare("SELECT full_name FROM profiles WHERE id = ?").get(BOB).full_name, "Bob");
});

/* ---------------- RLS: progresso ---------------- */

test("aluno não enxerga progresso de outro aluno", () => {
  const mission = db.prepare("SELECT id FROM missions WHERE day_number = 1").get();
  withAuthContext(db, { user_id: BOB }, (conn) => {
    conn
      .prepare(
        `INSERT INTO v_user_mission_progress_updatable
           (id, user_id, mission_id, status, completed_at)
         VALUES ('p-bob', ?, ?, 'completed', ?)`,
      )
      .run(BOB, mission.id, new Date().toISOString());
  });

  const aliceView = withAuthContext(db, { user_id: ALICE }, (conn) =>
    conn.prepare("SELECT * FROM v_user_mission_progress").all(),
  );
  assert.equal(aliceView.length, 0);

  const bobView = withAuthContext(db, { user_id: BOB }, (conn) =>
    conn.prepare("SELECT * FROM v_user_mission_progress").all(),
  );
  assert.equal(bobView.length, 1);
});

test("aluno não pode inserir progresso em nome de outro", () => {
  const mission = db.prepare("SELECT id FROM missions WHERE day_number = 2").get();
  assert.throws(
    () =>
      withAuthContext(db, { user_id: ALICE }, (conn) => {
        conn
          .prepare(
            `INSERT INTO v_user_mission_progress_updatable
               (id, user_id, mission_id, status)
             VALUES ('p-fake', ?, ?, 'in_progress')`,
          )
          .run(BOB, mission.id);
      }),
    /forbidden/,
  );
});

test("aluno não pode excluir progresso de outro", () => {
  withAuthContext(db, { user_id: ALICE }, (conn) => {
    const result = conn
      .prepare("DELETE FROM v_user_mission_progress_updatable WHERE id = 'p-bob'")
      .run();
    assert.equal(result.changes, 0);
  });
  const still = db.prepare("SELECT COUNT(*) AS c FROM user_mission_progress WHERE id = 'p-bob'").get().c;
  assert.equal(still, 1);
});

/* ---------------- RLS: favoritos ---------------- */

test("favoritos são únicos por usuário e isolados", () => {
  const sign = db.prepare("SELECT id FROM mission_signs ORDER BY order_index LIMIT 1").get();
  withAuthContext(db, { user_id: ALICE }, (conn) => {
    conn
      .prepare("INSERT INTO v_user_saved_signs_updatable (id, user_id, sign_id) VALUES (?, ?, ?)")
      .run("sav-1", ALICE, sign.id);
  });
  assert.throws(
    () =>
      withAuthContext(db, { user_id: ALICE }, (conn) => {
        conn
          .prepare(
            "INSERT INTO v_user_saved_signs_updatable (id, user_id, sign_id) VALUES (?, ?, ?)",
          )
          .run("sav-2", ALICE, sign.id);
      }),
    /UNIQUE/,
  );
  const bobSaved = withAuthContext(db, { user_id: BOB }, (conn) =>
    conn.prepare("SELECT * FROM v_user_saved_signs").all(),
  );
  assert.equal(bobSaved.length, 0);
});

/* ---------------- RLS: escrita de conteúdo ---------------- */

test("aluno não administra conteúdo; admin sim", () => {
  const asAlice = withAuthContext(db, { user_id: ALICE }, (conn) =>
    conn.prepare("SELECT COUNT(*) AS c FROM v_missions_admin").get().c,
  );
  assert.equal(asAlice, 0);

  // Views de conteúdo não têm trigger INSTEAD OF de escrita: aluno não grava.
  assert.throws(() =>
    withAuthContext(db, { user_id: ALICE }, (conn) => {
      conn.prepare("UPDATE v_missions_admin SET subtitle = 'hack' WHERE day_number = 1").run();
    }),
  );

  // Admin pode ler tudo pela view administrativa.
  const asAdmin = withAuthContext(db, { user: { id: ADMIN, role: "admin" } }, (conn) =>
    conn.prepare("SELECT COUNT(*) AS c FROM v_missions_admin").get().c,
  );
  assert.equal(asAdmin, 7);

  // Escrita de conteúdo acontece via contexto de sistema (seed/CLI).
  withSystemContext(db, (conn) => {
    const result = conn
      .prepare("UPDATE missions SET subtitle = 'Novo subtítulo' WHERE day_number = 1")
      .run();
    assert.equal(result.changes, 1);
  });
});

/* ---------------- Carimbos ---------------- */

test("updated_at muda em updates", async () => {
  const before = db.prepare("SELECT updated_at FROM profiles WHERE id = ?").get(ALICE).updated_at;
  withAuthContext(db, { user_id: ALICE }, (conn) => {
    conn.prepare("UPDATE v_profiles_updatable SET current_day = 4 WHERE id = ?").run(ALICE);
  });
  const after = db.prepare("SELECT updated_at FROM profiles WHERE id = ?").get(ALICE).updated_at;
  assert.notEqual(before, after);
});

console.info(lines.join("\n"));
console.info(`\n${passed} verificações passaram${process.exitCode ? " (com falhas acima)" : ""}.`);
db.close();
