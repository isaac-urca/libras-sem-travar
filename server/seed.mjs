/**
 * Seed dos 7 dias do desafio "Libras Sem Travar".
 *
 * Idempotente por natureza: cada missão tem `day_number` único e cada item
 * tem UUID determinístico (derivado do conteúdo). Rodar o seed várias vezes
 * atualiza o conteúdo em vez de duplicar registros.
 *
 * Uso:
 *   node server/seed.mjs         (grava no banco de dev data/libras-sem-travar.db)
 *   import { seedContent } from "./seed.mjs" — testável em memória
 *
 * Os vídeos são placeholders `.mp4` estáveis (mesmo host/estrutura do
 * provedor real), no formato:
 *   https://cdn.librasemtravar.example/videos/<dia>-<slug>.mp4
 */
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIDEO_BASE = "https://cdn.librasemtravar.example/videos";

/** UUID v4 determinístico (namespace próprio) para ids previsíveis no seed. */
function stableId(key) {
  const hash = createHash("sha1").update(`libras-sem-travar:${key}`).digest("hex");
  const variant = ((parseInt(hash[16], 16) & 0x3) | 0x8).toString(16);
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `${variant}${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Conteúdo pedagógico — cada sinal traz dicas de execução e notas linguísticas
 * contextualizadas para a comunidade surda brasileira.
 */
const MISSIONS = [
  {
    day: 1,
    title: "Primeiros contatos",
    subtitle: "Meus Primeiros Sinais",
    objective:
      "Apresentar cumprimentos e interações iniciais para quebrar o gelo e iniciar uma conversa em LIBRAS com respeito.",
    estimatedTime: 5,
    signs: [
      {
        name: "Oi / Olá",
        tips: "Mão aberta com a palma para frente, na altura do rosto, acenando levemente de um lado para o outro. Sorria: a expressão facial faz parte do sinal.",
        notes: "É o sinal de abertura mais comum em encontros da comunidade surda. O aceno não é apressado — ele marca a intenção de interagir.",
      },
      {
        name: "Bom dia",
        tips: "Combine o sinal de 'bom' (mão em garra que se afasta da boca) com o de 'manhã' (mão fechada tocando a testa e subindo). Faça primeiro 'bom', depois 'manhã'.",
        notes: "Assim como no português, a ordem é 'bom' + 'dia'. Usar apenas 'manhã' isolado muda o sentido para 'período da manhã'.",
      },
      {
        name: "Boa tarde",
        tips: "Sinal de 'boa' (mão em garra à frente do peito que se afasta) seguido de 'tarde' (braço dobrado no antebraço, como se marcar o sol inclinando).",
        notes: "Usado entre o meio-dia e o início da noite. Pode ser feita uma leve inclinação de cabeça para reforçar o cumprimento.",
      },
      {
        name: "Boa noite",
        tips: "Sinal de 'boa' + mão com dedos juntos descendo sobre a palma da outra mão, no sentido de 'o dia caindo'.",
        notes: "Também serve como despedida ao final da noite. Combinar com o sinal de 'até logo' deixa a saída mais amigável.",
      },
      {
        name: "Tudo bem?",
        tips: "Mão solta, palma para frente, com o polegar estendido; mova levemente o pulso de um lado para o outro. Inclinar a cabeça e levantar as sobrancelhas marca a pergunta.",
        notes: "Equivale a 'como você está?'. A expressão facial interrogativa é obrigatória: sem ela, o sinal fica sem sentido.",
      },
    ],
    practices: [
      {
        title: "Cumprimente o espelho",
        scenario: "Você chega à casa de um amigo surdo pela manhã.",
        instruction:
          "1) Em pé diante do espelho, faça 'Oi / Olá'; 2) emende 'Bom dia'; 3) finalize com 'Tudo bem?'. Repita 3 vezes mantendo o contato visual como se o espelho fosse a pessoa.",
      },
    ],
  },
  {
    day: 2,
    title: "Apresentando-se",
    subtitle: "Quem eu sou em LIBRAS",
    objective:
      "Realizar apresentação pessoal e soletração de nomes próprios usando o alfabeto manual com fluidez básica.",
    estimatedTime: 6,
    signs: [
      {
        name: "Meu nome",
        tips: "Aponte para si mesmo com o indicador (sinal de 'meu') e em seguida faça o sinal de 'nome', como dois dedos batendo levemente sobre o peito.",
        notes: "Na cultura surda, o sinal pessoal é conferido por alguém da comunidade surda; soletrar o nome é apenas o primeiro passo.",
      },
      {
        name: "Seu nome",
        tips: "Aponte para a pessoa com o indicador e em seguida faça o sinal de 'nome'. Sobrancelhas franzidas indicam pergunta.",
        notes: "A direção do apontamento troca o sentido de 'meu' para 'seu'. Apontar não é ofensa em LIBRAS — é gramática.",
      },
      {
        name: "Prazer em conhecer",
        tips: "Bata levemente as palmas das duas mãos à frente do peito, com expressão de contentamento e leve inclinação de cabeça.",
        notes: "Usado ao final da apresentação. A expressão facial sorridente é o que transmite o 'prazer'.",
      },
      {
        name: "Alfabeto manual básico",
        tips: "Forearm em posição neutra, mão aberta à frente do corpo. Datilologie letra por letra: A, B, C, D, E com a mão dominante. Letras com movimento (J, Z) são traçadas no ar.",
        notes: "No Brasil, a soletração manual só é usada para nomes próprios, siglas e termos sem sinal. Ela não substitui a LIBRAS.",
      },
    ],
    practices: [
      {
        title: "Simulação de apresentação pessoal",
        scenario: "Você se apresenta em um grupo de prática de LIBRAS com 4 pessoas.",
        instruction:
          "Soletre seu primeiro nome letra por letra, depois sinalize 'Meu nome', finalize com 'Prazer em conhecer'. Grave um vídeo de 30 segundos e reassista para corrigir a clareza das letras.",
      },
      {
        title: "Soletração cronometrada",
        scenario: "Alguém precisa anotar seu sobrenome sem sinais disponíveis.",
        instruction:
          "Soletre o sobrenome três vezes seguidas sem pausa. Cronometre cada tentativa e busque reduzir o tempo mantendo a nitidez das letras.",
      },
    ],
  },
  {
    day: 3,
    title: "Conhecendo pessoas",
    subtitle: "Perguntas para iniciar uma conversa",
    objective:
      "Fazer perguntas simples e se posicionar sobre a própria relação com a língua, falando sobre ser ouvinte e sobre aprender LIBRAS.",
    estimatedTime: 5,
    signs: [
      {
        name: "Qual",
        tips: "Mão com o dedo indicador estendido, palma para o lado, girando o pulso como se apontasse opções.",
        notes: "Palavra interrogativa. A entonação da pergunta vem das sobrancelhas e da inclinação de cabeça, não do som.",
      },
      {
        name: "Onde",
        tips: "Indicador estendido, palma para cima, movimentando a mão levemente de um lado para o outro.",
        notes: "Em perguntas com 'onde', a expressão facial interrogativa (testa franzida) é obrigatória.",
      },
      {
        name: "Você aprender LIBRAS?",
        tips: "Aponte para o interlocutor ('você'), faça o sinal de 'aprender' (mão em garra recolhendo informação para a cabeça) e soletre LIBRAS em letras ou use o sinal da língua.",
        notes: "Estrutura típica de LIBRAS: assunto primeiro, verbo depois. A pergunta se forma pela expressão facial.",
      },
      {
        name: "Eu sou ouvinte",
        tips: "Aponte para si ('eu') e coloque dois dedos indicadores perto dos lábios, afastando-os levemente (indicando voz).",
        notes: "Pessoa ouvinte é quem escuta. O sinal reconhece a diferença sem juízo de valor — a comunidade surda valoriza o esforço em aprender a língua.",
      },
      {
        name: "Você surdo?",
        tips: "Aponte para o interlocutor e toque com o indicador atrás da orelha e depois perto da boca, com expressão de pergunta.",
        notes: "Use a pergunta com naturalidade. Em muitas comunidades, o sinal regional varia; perguntar é sempre melhor que supor.",
      },
    ],
    practices: [
      {
        title: "Roda de perguntas",
        scenario: "Numa oficina de LIBRAS, você conhece uma pessoa surda pela primeira vez.",
        instruction:
          "Em sequência: 'Qual seu nome?', 'Onde você aprende LIBRAS?' e 'Eu sou ouvinte, estou aprendendo'. Repita em frente ao espelho cuidando das expressões faciais.",
      },
    ],
  },
  {
    day: 4,
    title: "Família e Conexões",
    subtitle: "As pessoas da minha vida",
    objective:
      "Nomear relações familiares e falar sobre vínculos pessoais em LIBRAS com clareza e contexto.",
    estimatedTime: 5,
    signs: [
      {
        name: "Pai",
        tips: "Mão aberta com os dedos tocando a testa (parte superior do rosto), como um chapéu.",
        notes: "O sinal é feito na região da testa; a posição no corpo indica o gênero da relação na maioria dos sinais de família.",
      },
      {
        name: "Mãe",
        tips: "Mão aberta tocando o queixo ou a lateral do rosto inferior (bochecha).",
        notes: "Contraste direto com 'pai' (testa x bochecha): a oposição de altura marca o par na língua.",
      },
      {
        name: "Filho / Filha",
        tips: "Mão em garra tocando a lateral da cintura, como segurando uma criança pequena; movimento de baixo para cima.",
        notes: "Variação de altura (criança pequena x adulta) pode ser indicada pela posição da mão.",
      },
      {
        name: "Amigo",
        tips: "Dois dedos indicadores curvados, um batendo contra o outro, com expressão de proximidade.",
        notes: "Amizade tem status especial na comunidade surda: o vínculo de pares é central para o acesso à língua e à cultura.",
      },
      {
        name: "Família",
        tips: "Mão em 'F' (indicador e polegar se tocando, demais dedos estendidos) desenhando um círculo horizontal à frente do corpo.",
        notes: "O círculo representa o ajuntamento de pessoas. Famílias com pessoas surdas são chamadas de 'famílias bilíngues'.",
      },
    ],
    practices: [
      {
        title: "Meu mapa familiar",
        scenario: "Você conta sobre sua família a um colega surdo.",
        instruction:
          "Sinalize 'Minha família' seguida de cada parente: pai, mãe, filho. Use a expressão facial de afeição e repita a sequência em ordem natural de apresentação.",
      },
    ],
  },
  {
    day: 5,
    title: "Sentimentos e Expressões",
    subtitle: "Expressar o que sinto",
    objective:
      "Usar expressão corporal e facial para comunicar emoções e estados, que em LIBRAS têm valor gramatical.",
    estimatedTime: 6,
    signs: [
      {
        name: "Feliz",
        tips: "Mãos abertas esfregando o peito em círculos para cima, com sorriso amplo e olhos brilhantes.",
        notes: "Na LIBRAS, a expressão facial não é decoração: ela carrega o significado e a intensidade da emoção.",
      },
      {
        name: "Triste",
        tips: "Mãos com dedos próximos descendo pela frente do rosto, cabeça baixa e expressão de melancolia.",
        notes: "Enfatizar a tristeza pede expressão facial correspondente — sem ela, o sinal perde força.",
      },
      {
        name: "Calmo",
        tips: "Mãos abertas, palmas para baixo, descendo lentamente da altura do peito até a cintura.",
        notes: "O movimento lento e constante reforça a ideia de tranquilidade.",
      },
      {
        name: "Cansado",
        tips: "Mão aberta no peito ou na testa, com movimentos lentos de respiração e ombros levemente caídos.",
        notes: "Pode se combinar com 'muito' para intensificar: 'muito cansado'.",
      },
      {
        name: "Obrigado",
        tips: "Ponta dos dedos tocando o queixo, movendo-se para frente e para baixo em direção à pessoa.",
        notes: "É o sinal de gratidão mais ensinado. Feito com expressão firme, demonstra respeito pela ajuda recebida.",
      },
      {
        name: "Desculpe",
        tips: "Mão fechada, punho fechado, girando sobre o peito em círculos pequenos, com expressão de arrependimento.",
        notes: "Também usado para pedir licença ou interromper alguém educadamente.",
      },
    ],
    practices: [
      {
        title: "Diário de emoções em LIBRAS",
        scenario: "Ao final do dia, você conta como se sentiu a um amigo surdo.",
        instruction:
          "Escolha três sentimentos dos aprendidos. Sinalize cada um com a expressão facial correspondente e conecte com 'eu' antes de cada sinal. Grave para comparar expressividade.",
      },
    ],
  },
  {
    day: 6,
    title: "Situações Cotidianas",
    subtitle: "Pedir ajuda e resolver imprevistos",
    objective:
      "Solicitar apoio, pedir repetição e ajustar a comunicação em situações do dia a dia.",
    estimatedTime: 5,
    signs: [
      {
        name: "Por favor",
        tips: "Mão aberta com a palma para cima, deslizando sobre o peito em movimento circular.",
        notes: "Usado para pedir. Combinado com 'obrigado', o par forma a base da cortesia em LIBRAS.",
      },
      {
        name: "Ajuda",
        tips: "Mão em concha apoiada na palma da outra mão, movendo ambas para cima.",
        notes: "Não confunda com 'ajudar-se'. O sinal de pedido de ajuda pode ser acompanhado de expressão de necessidade.",
      },
      {
        name: "Não entender",
        tips: "Indicador tocando a testa lateral, seguido de sinal negativo ('não') com a cabeça movendo para os lados.",
        notes: "É totalmente aceitável sinalizar que não entendeu. Faz parte da comunicação bilíngue pedir esclarecimento.",
      },
      {
        name: "Repetir",
        tips: "Mão fechada com indicador e polegar, girando o punho em um arco para frente, indicando 'de novo'.",
        notes: "Use com 'por favor' para tornar o pedido gentil: 'Repetir, por favor'.",
      },
      {
        name: "Devagar",
        tips: "Mãos abertas uma ao lado da outra, movendo lentamente de cima para baixo em espiral.",
        notes: "Comunicação com pessoas ouvintes aprendizes: pedir 'devagar' é uma estratégia válida e não ofende.",
      },
    ],
    practices: [
      {
        title: "Fila do banco",
        scenario: "Numa fila, uma pessoa surda não entendeu o que o atendente disse.",
        instruction:
          "Simule a intervenção: 'Não entender' + 'Repetir, por favor' + 'Devagar'. Treine a sequência mantendo contato visual e tempo de resposta calmo.",
      },
    ],
  },
  {
    day: 7,
    title: "Minha Primeira Interação",
    subtitle: "Diálogo completo em LIBRAS",
    objective:
      "Integrar todo o aprendizado da semana em um diálogo prático completo de apresentação, família e sentimentos.",
    estimatedTime: 7,
    signs: [
      { name: "Oi / Olá", tips: "Revisão do Dia 01: aceno aberto e sorridente.", notes: "Abra sempre o diálogo com contato visual antes do sinal." },
      { name: "Tudo bem?", tips: "Revisão do Dia 01 com expressão interrogativa.", notes: "Pergunta de abertura padrão em conversas com surdos." },
      { name: "Meu nome", tips: "Revisão do Dia 02: indicador no peito e sinal de nome.", notes: "Após o sinal, soletre o nome para esclarecer." },
      { name: "Prazer em conhecer", tips: "Revisão do Dia 02 com sorriso.", notes: "Fecha a apresentação e convida à continuidade." },
      { name: "Família", tips: "Revisão do Dia 04: círculo com a mão em 'F'.", notes: "Contextualiza quem são as pessoas da sua vida." },
      { name: "Obrigado / Desculpe", tips: "Revisão do Dia 05: gratidão e pedido de licença.", notes: "Encerra o diálogo mantendo o respeito e a cortesia." },
    ],
    practices: [
      {
        title: "Diálogo das boas-vindas",
        scenario:
          "Você encontra uma pessoa surda em um evento e conversa pela primeira vez.",
        instruction:
          "Ensaie o diálogo completo: Oi → Tudo bem? → Meu nome + soletração → Prazer em conhecer → Família → Obrigado. Filme a sequência inteira, sem cortes, mantendo o contato visual.",
      },
      {
        title: "Encerramento cortês",
        scenario: "O encontro terminou e você precisa sair com educação.",
        instruction:
          "Sinalize 'Desculpe' + 'Obrigado' + 'Boa noite'. Repita três vezes variando a velocidade até o gesto parecer natural.",
      },
    ],
  },
];

/** Upsert de uma missão e de seus sinais/práticas. */
function upsertMission(db, mission) {
  const missionId = stableId(`mission:${mission.day}`);
  db.prepare(
    `INSERT INTO missions
       (id, day_number, title, subtitle, objective, estimated_time_minutes, order_index, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title,
       subtitle = excluded.subtitle,
       objective = excluded.objective,
       estimated_time_minutes = excluded.estimated_time_minutes,
       order_index = excluded.order_index,
       is_published = excluded.is_published,
       day_number = excluded.day_number`,
  ).run(
    missionId,
    mission.day,
    mission.title,
    mission.subtitle,
    mission.objective,
    mission.estimatedTime ?? 5,
    mission.day,
  );

  mission.signs.forEach((sign, index) => {
    const signId = stableId(`sign:${mission.day}:${slugify(sign.name)}`);
    db.prepare(
      `INSERT INTO mission_signs
         (id, mission_id, name, video_url, execution_tips, linguistic_notes, order_index)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         mission_id = excluded.mission_id,
         name = excluded.name,
         video_url = excluded.video_url,
         execution_tips = excluded.execution_tips,
         linguistic_notes = excluded.linguistic_notes,
         order_index = excluded.order_index`,
    ).run(
      signId,
      missionId,
      sign.name,
      `${VIDEO_BASE}/${String(mission.day).padStart(2, "0")}-${slugify(sign.name)}.mp4`,
      sign.tips,
      sign.notes,
      index + 1,
    );
  });

  mission.practices.forEach((practice, index) => {
    const practiceId = stableId(
      `practice:${mission.day}:${slugify(practice.title)}`,
    );
    db.prepare(
      `INSERT INTO mission_practices
         (id, mission_id, title, scenario_prompt, instruction, order_index)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         mission_id = excluded.mission_id,
         title = excluded.title,
         scenario_prompt = excluded.scenario_prompt,
         instruction = excluded.instruction,
         order_index = excluded.order_index`,
    ).run(
      practiceId,
      missionId,
      practice.title,
      practice.scenario,
      practice.instruction,
      index + 1,
    );
  });

  return missionId;
}

/**
 * Popula as missões. Recebe uma conexão SQLite já com o schema aplicado.
 * Pode ser chamado várias vezes (idempotente).
 * @returns {{ missions: number, signs: number, practices: number }}
 */
export function seedContent(connection) {
  connection.exec("BEGIN IMMEDIATE;");
  try {
    const ids = MISSIONS.map((mission) => upsertMission(connection, mission));
    connection.exec("COMMIT;");
    return {
      missions: ids.length,
      signs: MISSIONS.reduce((total, m) => total + m.signs.length, 0),
      practices: MISSIONS.reduce((total, m) => total + m.practices.length, 0),
    };
  } catch (error) {
    try {
      connection.exec("ROLLBACK;");
    } catch {
      /* noop */
    }
    throw error;
  }
}

/** Executa o seed contra o banco de desenvolvimento padrão. */
export async function runSeedCli() {
  const { db } = await import("./db.mjs");
  const summary = seedContent(db);
  console.info(
    `[seed] ${summary.missions} missões, ${summary.signs} sinais e ` +
      `${summary.practices} práticas sincronizados.`,
  );
  return summary;
}

// Execução direta: node server/seed.mjs
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__dirname, "seed.mjs")) {
  await runSeedCli();
}

export { MISSIONS };
