#!/usr/bin/env node
/**
 * Testes de regressão do modo automático.
 *
 * Carrega content/engine.js fora da extensão (modo de teste, sem chrome.storage)
 * e confere a arbitragem dos itens entre forja, venda, aprimoramento, alquimia
 * e transmog. Roda com Node.js 20+ e não precisa de dependências.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const codigo = fs.readFileSync(path.join(root, "content", "engine.js"), "utf8");

function carregarEngine(opcoes = {}) {
  const fetchPadrao = async () => ({ ok: true, status: 204, json: async () => ({}) });
  const contexto = {
    console: { log() {}, warn() {}, error() {} },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    fetch: opcoes.fetch || fetchPadrao,
    document: {
      scripts: [],
      visibilityState: "hidden",
      dispatchEvent() {},
      documentElement: { dataset: {} }
    },
    navigator: {},
    localStorage: { getItem: () => "token" },
    location: { origin: "https://riftstream.com.br" },
    __FORJA_SIMULAR: opcoes.simular !== false,
    __plano: []
  };
  contexto.window = contexto;
  vm.createContext(contexto);
  vm.runInContext(codigo, contexto, { filename: "content/engine.js" });
  const api = contexto.window.__forjaTeste;
  assert.ok(api, "engine deveria expor __forjaTeste fora da extensão");
  return api;
}

let seq = 0;
function item(extra = {}) {
  seq += 1;
  return {
    id: `item-${seq}`,
    name: `Item ${seq}`,
    slot: "weapon",
    rarity: 2,
    itemLevel: 100,
    equipped: false,
    favorite: false,
    gems: [],
    ...extra
  };
}

function configAuto(extra = {}) {
  return {
    auto: true,
    forge: {
      ligado: true,
      auto: true,
      raridades: {
        comum: true, incomum: true, raro: true, epico: true,
        lendario: true, imortal: false
      },
      tipos: { arma: true, elmo: true, armadura: true, anel: true }
    },
    sell: { ligado: true, rarity: 2, level: 9999 },
    enhance: { ligado: true },
    alchemy: { ligado: false, reciclar: false },
    transmog: { ligado: true, alvoSlot: "arma", fonteSlot: "arma" },
    lote: { ligado: false, rarity: 2, level: 40 },
    ...extra
  };
}

const testes = [];
function teste(nome, fn) {
  testes.push({ nome, fn });
}

teste("protege grupo incompleto e completa quando o 4º item chega", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [
    item({ itemLevel: 100 }),
    item({ itemLevel: 101 }),
    item({ itemLevel: 102 })
  ];
  const ch = { items: itens, cls: "warrior" };

  assert.equal(api.gruposForja(ch).length, 0, "3 raros ainda não formam grupo de 4");
  assert.deepEqual([...api.idsDaForja(ch)].sort(), itens.map((i) => i.id).sort(),
    "os 3 raros precisam ficar reservados para a forja");

  const quarto = item({ itemLevel: 103 });
  const ch2 = { items: [...itens, quarto], cls: "warrior" };
  const grupos = api.gruposForja(ch2);
  assert.equal(grupos.length, 1, "com o 4º raro o grupo fica pronto");
  assert.equal(grupos[0].itens.length, 4);
  assert.equal(api.idsDaForja(ch2).size, 4);
});

teste("venda não leva itens reservados pela forja", async () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  // 3 raros próximos (grupo quase completo), 1 raro alto solto (semente) e
  // 1 raro baixo que pode ser vendido.
  const reservados = [
    item({ itemLevel: 100 }),
    item({ itemLevel: 101 }),
    item({ itemLevel: 102 }),
    item({ itemLevel: 300 })
  ];
  const descartavel = item({ itemLevel: 50, name: "Raro velho" });
  const ch = { items: [...reservados, descartavel], cls: "warrior", gold: 100000 };

  const protegidos = api.idsDaForja(ch);
  for (const i of reservados) assert.ok(protegidos.has(i.id), `${i.name} deveria estar reservado`);
  assert.ok(!protegidos.has(descartavel.id), "o raro baixo isolado pode ser vendido");
  assert.ok(api.elegivelVenda(descartavel), "o raro baixo é elegível para venda");

  const vendeu = await api.venderItens(ch);
  assert.equal(vendeu, true, "deveria vender o item não reservado");
  const plano = api.plano();
  assert.ok(plano.some((linha) => linha.includes("Raro velho")),
    "a venda precisa escolher o item que não está reservado");
  assert.ok(!plano.some((linha) => reservados.some((r) => linha.includes(r.name))),
    "a venda não pode levar material da forja");
});

teste("drops chegando um de cada vez continuam reservados até formar o grupo", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [];
  for (let n = 0; n < 4; n += 1) {
    itens.push(item({ itemLevel: 100 + n, name: `Raro ${n + 1}` }));
    const ch = { items: itens, cls: "warrior" };
    const protegidos = api.idsDaForja(ch);
    assert.equal(protegidos.size, itens.length,
      `o drop ${n + 1} precisa ficar reservado para a forja`);
    assert.equal(api.gruposForja(ch).length, n === 3 ? 1 : 0,
      `grupos prontos no drop ${n + 1}`);
  }
});

teste("raridade desligada não esconde o grupo de nível baixo", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto({
    forge: {
      ligado: true,
      auto: true,
      raridades: {
        comum: true, incomum: true, raro: true, epico: true,
        lendario: true, imortal: true
      },
      tipos: { arma: true, elmo: true, armadura: true, anel: true }
    }
  }));
  const comuns = [
    item({ itemLevel: 10, rarity: 0 }),
    item({ itemLevel: 11, rarity: 0 }),
    item({ itemLevel: 12, rarity: 0 })
  ];
  const imortais = [
    item({ itemLevel: 300, rarity: 6 }),
    item({ itemLevel: 301, rarity: 6 }),
    item({ itemLevel: 302, rarity: 6 }),
    item({ itemLevel: 303, rarity: 6 })
  ];
  const grupos = api.gruposForja({ items: [...comuns, ...imortais], cls: "warrior" });
  assert.ok(grupos.some((g) => g.r === 0), "o grupo comum precisa continuar disponível");
  assert.ok(grupos.some((g) => g.r === 6), "o grupo imortal também é válido");
});

teste("agrupa por raridade e tipo, como a forja do jogo", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [
    item({ itemLevel: 5 }),
    item({ itemLevel: 100 }),
    item({ itemLevel: 300 }),
    item({ itemLevel: 77 })
  ];
  // O site agrupa só por `${raridade}|${slot}`: níveis distantes formam grupo.
  assert.equal(api.gruposForja({ items: itens, cls: "warrior" }).length, 1,
    "5, 77, 100 e 300 são o mesmo grupo (raro/arma) e o jogo aceita forjar");
});

teste("raro precisa de 4 itens e forja os mais altos", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [
    item({ itemLevel: 90 }),
    item({ itemLevel: 150 }),
    item({ itemLevel: 210 }),
    item({ itemLevel: 120 }),
    item({ itemLevel: 60 })
  ];
  const grupos = api.gruposForja({ items: itens, cls: "warrior" });
  assert.equal(grupos.length, 1);
  assert.equal(grupos[0].precisa, 4, "raro -> épico exige 4 itens, como zl(t) no jogo");
  assert.equal(
    grupos[0].itens.map((i) => i.itemLevel).join(","),
    "210,150,120,90",
    "os 4 mais altos vão para a forja"
  );
  // A reserva é o grupo da vez: 4 dos 5, nunca a mochila inteira.
  const reservados = api.idsDaForja({ items: itens, cls: "warrior" });
  assert.equal(reservados.size, 4, "só os 4 mais altos ficam presos na forja");
  assert.ok(!reservados.has(itens[4].id), "o item de nv 60 volta a ser vendável");
});

teste("8 raros do mesmo tipo contam 2 forjas, como o badge do jogo", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = Array.from({ length: 8 }, (_, n) => item({ itemLevel: 100 + n }));
  const grupos = api.gruposForja({ items: itens, cls: "warrior" });
  assert.equal(grupos.length, 2, "o jogo mostra 2 no badge da aba Forja");
  assert.equal(grupos[0].itens.length, 4);
  assert.equal(grupos[1].itens.length, 4);
  assert.equal(api.idsDaForja({ items: itens, cls: "warrior" }).size, 8,
    "os 8 estão presos: saem nas próximas rodadas");
});

teste("mochila cheia solta os grupos incompletos para a alquimia", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  // 3 raros (grupo incompleto, precisa 4) + 4 azuis... no jogo raro também
  // precisa de 4; o grupo completo é de elmos para não se misturar.
  const incompletos = [
    item({ itemLevel: 100, name: "Arma 1" }),
    item({ itemLevel: 101, name: "Arma 2" }),
    item({ itemLevel: 102, name: "Arma 3" })
  ];
  const completo = [
    item({ itemLevel: 110, slot: "helmet", name: "Elmo 1" }),
    item({ itemLevel: 111, slot: "helmet", name: "Elmo 2" }),
    item({ itemLevel: 112, slot: "helmet", name: "Elmo 3" }),
    item({ itemLevel: 113, slot: "helmet", name: "Elmo 4" })
  ];
  const cheio = { items: [...incompletos, ...completo], cls: "warrior", capacity: 8 };

  assert.equal(api.mochilaEmPressao(cheio), true, "7/8 já é pressão (85%)");
  const protegidos = api.idsDaForja(cheio);
  assert.equal(protegidos.size, 4, "só o grupo completo fica reservado");
  for (const i of incompletos) {
    assert.ok(!protegidos.has(i.id), `${i.name} precisa voltar para a alquimia`);
  }
});

teste("mochila folgada ainda guarda o grupo incompleto", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [
    item({ itemLevel: 100 }),
    item({ itemLevel: 101 }),
    item({ itemLevel: 102 })
  ];
  const ch = { items: itens, cls: "warrior", capacity: 50 };
  assert.equal(api.mochilaEmPressao(ch), false);
  assert.equal(api.idsDaForja(ch).size, 3, "os 3 ficam guardados até o 4º chegar");
});

teste("aprimoramento não usa doador reservado pela forja", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const equipado = item({ itemLevel: 200, equipped: true, name: "Equipado" });
  const grupo = [
    item({ itemLevel: 100 }),
    item({ itemLevel: 101 }),
    item({ itemLevel: 102 })
  ];
  const sementeAlta = item({ itemLevel: 300 });
  const doadorLivre = item({ itemLevel: 50, name: "Doador livre" });
  const ch = { items: [equipado, ...grupo, sementeAlta, doadorLivre], cls: "warrior" };

  const protegidos = api.idsDaForja(ch);
  const plano = api.planoAprimorar(ch);
  assert.ok(plano.length > 0, "deveria existir um plano de aprimoramento");
  for (const p of plano) {
    assert.ok(!protegidos.has(p.alvo.id), "alvo não pode ser reservado");
    for (const d of p.doadores) {
      assert.ok(!protegidos.has(d.id), `${d.name} está reservado e não pode ser doador`);
    }
  }
  assert.ok(plano.some((p) => p.doadores.some((d) => d.id === doadorLivre.id)),
    "o doador livre deveria ser usado");
});

teste("transmog não consome molde reservado pela forja", async () => {
  const api = carregarEngine();
  api.definirSettings(configAuto({ alchemy: { ligado: false, reciclar: false } }));
  const alvo = item({ itemLevel: 200, equipped: true, name: "Arma equipada" });
  const grupo = [
    item({ itemLevel: 100, name: "Material 1" }),
    item({ itemLevel: 101, name: "Material 2" }),
    item({ itemLevel: 102, name: "Material 3" })
  ];
  const sementeAlta = item({ itemLevel: 300, name: "Semente alta" });
  const moldeLivre = item({ itemLevel: 50, name: "Molde livre", tier: 9, kind: 2, look: 4 });
  const ch = { items: [alvo, ...grupo, sementeAlta, moldeLivre], cls: "warrior", gold: 100000 };

  const fez = await api.transmogUm(ch);
  assert.equal(fez, true, "deveria aplicar o transmog com o molde livre");
  assert.ok(api.stats.transmogAlvos[alvo.id], "o alvo precisa ser lembrado");
  const fezDeNovo = await api.transmogUm(ch);
  assert.equal(fezDeNovo, false, "não pode repetir o mesmo alvo");
  assert.ok(!api.idsDaForja(ch).has(moldeLivre.id), "o molde usado não era reservado");
});

teste("modo automático desliga a venda automática do site", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto({ lote: { ligado: true, rarity: 2, level: 40 } }));
  assert.equal(api.cfg.settings.lote.ligado, false,
    "o autosell do site não pode competir com a forja");

  api.definirSettings(configAuto({ auto: false, lote: { ligado: true, rarity: 2, level: 40 } }));
  assert.equal(api.cfg.settings.lote.ligado, true,
    "fora do modo automático o jogador ainda pode escolher o autosell");
});

teste("modo automático desliga o autosell do site ao abrir a aba", async () => {
  const chamadas = [];
  const fetch = async (url) => {
    chamadas.push(String(url));
    return { ok: true, status: 204, json: async () => ({}) };
  };

  const auto = carregarEngine({ fetch });
  auto.definirSettings(configAuto());
  assert.equal(auto.cfg.settings.lote.ligado, false);
  await auto.configurarVendaLote();
  await auto.configurarVendaLote();
  assert.equal(chamadas.filter((u) => u.includes("/api/shop/autosell")).length, 1,
    "no automático o autosell do site precisa ser desligado uma vez, sem repetir todo ciclo");

  chamadas.length = 0;
  const manual = carregarEngine({ fetch });
  // Fora do automático e sem nada configurado pela extensão nesta sessão, a
  // escolha manual feita no site não pode ser sobrescrita ao abrir a aba.
  manual.definirSettings(configAuto({ auto: false, lote: { ligado: false } }));
  await manual.configurarVendaLote();
  assert.equal(chamadas.length, 0, "o painel não deve desligar o autosell que o jogador ligou no site");
});

teste("rodada completa: forja acontece com venda, alquimia, aprimoramento e transmog ligados", async () => {
  const equipado = item({ itemLevel: 200, equipped: true, name: "Arma equipada" });
  const material = [
    item({ itemLevel: 100, name: "Raro A" }),
    item({ itemLevel: 101, name: "Raro B" }),
    item({ itemLevel: 102, name: "Raro C" }),
    item({ itemLevel: 103, name: "Raro D" })
  ];
  const personagem = {
    name: "Teste", cls: "warrior", level: 100, power: 1000, gold: 1000000,
    items: [equipado, ...material],
    gems: [],
    statLevels: {},
    statCosts: {}
  };
  const responder = (corpo) => ({ ok: true, status: 200, json: async () => corpo });
  const api = carregarEngine({
    fetch: async (url) => {
      if (url.includes("/compare")) return responder({ power: 100, newPower: 90 });
      if (url.includes("/api/me/character")) return responder(personagem);
      if (url.includes("/api/me/alchemy")) {
        return responder({ enabled: true, level: 1, maxLevel: 10, fragments: [], xp: 0, xpNeed: 100, xpReady: false });
      }
      return responder({});
    }
  });
  api.definirSettings(configAuto({
    alchemy: { ligado: true, reciclar: true, criar: true, subirNivel: true, slotAlvo: "arma", raridadeAlvo: 0 }
  }));

  await api.rodar();

  const plano = api.plano();
  assert.ok(plano.some((linha) => linha.startsWith("forja ")),
    `a rodada deveria forjar; plano: ${plano.join(" | ")}`);
  assert.ok(plano.some((linha) => linha.startsWith("forja raro arma")),
    "a forja precisa usar os raros reservados");
  assert.ok(!plano.some((linha) => linha.startsWith("vender ")),
    "a venda não pode levar o grupo que a forja vai usar");
});

teste("piso do resultado: Imortal sai 100+ e Arcano 130+ com material fraco", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const fracos = Array.from({ length: 4 }, () => item({ itemLevel: 10 }));
  const [loImortal, hiImortal] = api.resultadoFaixa(fracos, 6);
  assert.equal(loImortal, 100, "bundle: cH recebe piso 100 na fusão de Imortal");
  assert.equal(hiImortal, 100);
  const [loArcano, hiArcano] = api.resultadoFaixa(fracos, 7);
  assert.equal(loArcano, 130, "bundle: cH recebe piso 130 na fusão de Arcano");
  assert.equal(hiArcano, 130);
  const fortes = Array.from({ length: 4 }, () => item({ itemLevel: 400 }));
  assert.deepEqual([...api.resultadoFaixa(fortes, 7)], [459, 520],
    "com material alto o piso não morde");
});

teste("custo da forja bate com o jogo (sem folga de 15%)", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  // 4 itens nv 100 -> faixa 115..130, meio 122: (5+244)*7*2 = 3486.
  // No Arcano o piso 130 domina a faixa: (5+260)*11*2 = 5830.
  const itens = Array.from({ length: 4 }, () => item({ itemLevel: 100 }));
  assert.equal(api.estimarCusto(itens, 6), 3486);
  assert.equal(api.estimarCusto(itens, 7), 5830);
});


teste("chance da roleta = base + gelo (até 5) + pergaminho", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  api.roleta.chances[7] = 0.25;
  api.roleta.step = 0.02;
  api.roleta.gelo.set("7|weapon", 3);
  assert.ok(Math.abs(api.chanceDeForja(7, "weapon") - 0.31) < 1e-9, "25% + 3 falhas = 31%");
  assert.ok(Math.abs(api.chanceDeForja(7, "weapon", 0.5) - 0.81) < 1e-9, "Supremo (+50%) = 81%");
  api.roleta.gelo.set("7|weapon", 99);
  assert.ok(Math.abs(api.chanceDeForja(7, "weapon") - 0.35) < 1e-9, "gelo para no nível 5 (+10%)");
  api.roleta.chances[7] = 0.9;
  assert.equal(api.chanceDeForja(7, "weapon", 0.5), 1, "chance nunca passa de 100%");
  assert.equal(api.chanceDeForja(3, "weapon"), 1, "abaixo de Lendário não tem roleta");
});

teste("meta arcano conta por tipo o que falta para o set", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const itens = [
    ...Array.from({ length: 4 }, () => item({ slot: "weapon", rarity: 6, itemLevel: 120 })),
    item({ slot: "helmet", rarity: 7, itemLevel: 300, equipped: true }),
    item({ slot: "helmet", rarity: 6, itemLevel: 200 }),
    item({ slot: "armor", rarity: 6, itemLevel: 150 })
  ];
  const meta = api.metaArcano({ items: itens, cls: "warrior" });
  assert.equal(meta.total, 4);
  assert.equal(meta.prontos, 1, "só o elmo arcano equipado conta");
  assert.equal(meta.slots.weapon.tentativas, 1, "4 imortais = 1 tentativa de Arcano");
  assert.equal(meta.tentativas, 1);
});

teste("modo arcano libera a fusão de Imortal mesmo com o chip desligado", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto({
    forge: {
      ligado: true, auto: true, arcano: true,
      raridades: { comum: true, incomum: true, raro: true, epico: true, lendario: true, imortal: false },
      tipos: { arma: true, elmo: true, armadura: true, anel: true }
    }
  }));
  const imortais = Array.from({ length: 4 }, () => item({ slot: "weapon", rarity: 6, itemLevel: 150 }));
  const grupos = api.gruposForja({ items: imortais, cls: "warrior" });
  assert.equal(grupos.length, 1, "4 imortais formam 1 grupo de Arcano");
  assert.equal(grupos[0].r, 6, "a raridade do material é Imortal");
  assert.equal(grupos[0].precisa, 4);
});

teste("rodada: imortal só vira arcano acima da chance mínima", async () => {
  const itens = Array.from({ length: 4 }, () => item({ rarity: 6, itemLevel: 150 }));
  const ch = { name: "T", cls: "warrior", level: 100, power: 1000, gold: 1e6,
    items: itens, gems: [], statLevels: {}, statCosts: {} };
  const ok = (b) => ({ ok: true, status: 200, json: async () => b });
  const montar = () => carregarEngine({
    fetch: async (u) => u.includes("/compare") ? ok({ power: 100, newPower: 90 })
      : u.includes("/api/me/character") ? ok(ch) : ok({})
  });
  const cfg = (min) => configAuto({ forge: { ligado: true, auto: true, arcano: true,
    estrategia: "agressivo", chanceMinima: min,
    raridades: { comum: true, incomum: true, raro: true, epico: true, lendario: true, imortal: true },
    tipos: { arma: true, elmo: true, armadura: true, anel: true } } });
  const duro = montar();
  duro.definirSettings(cfg(90));
  await duro.rodar();
  assert.ok(!duro.plano().some((l) => l.startsWith("forja")), "25% < 90%: não arrisca");
  const solto = montar();
  solto.definirSettings(cfg(10));
  await solto.rodar();
  assert.ok(solto.plano().some((l) => l.startsWith("forja imortal arma") && l.includes("chance 25%")),
    `deveria forjar; plano: ${solto.plano().join(" | ")}`);
});

teste("Arcano vira Celestial nos 4 tipos e custa fator 16", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto({ forge: { ligado: true, auto: true, arcano: true, celestial: true,
    raridades: { comum: true, incomum: true, raro: true, epico: true, lendario: true, imortal: true },
    tipos: { arma: true, elmo: true, armadura: true, anel: true } } }));
  const arcanos = Array.from({ length: 4 }, () => item({ slot: "helmet", rarity: 7, itemLevel: 400 }));
  const grupos = api.gruposForja({ items: arcanos, cls: "warrior" });
  assert.equal(grupos.length, 1, "4 arcanos de elmo formam grupo de Celestial");
  assert.equal(grupos[0].precisa, 4);
  assert.equal(api.estimarCusto(arcanos, 8), 31456, "bundle: floor(400*1.15)=459, meio 489, (5+978)*16*2");
  const [lo, hi] = api.resultadoFaixa(arcanos, 8);
  assert.deepEqual([lo, hi], [459, 520]);
});

teste("Pergaminho da Biblioteca protege os itens nas roletas caras", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const biblioteca = item({ slot: "consumable", kind: "luckscroll", rarity: 7, look: 3, name: "Pergaminho da Biblioteca", bonus: -0.05, count: 1 });
  const supremo = item({ slot: "consumable", kind: "luckscroll", rarity: 7, look: 0, name: "Pergaminho Supremo de Sorte", bonus: 0.5, count: 1 });
  const ch = { items: [biblioteca, supremo], cls: "warrior" };
  const escolhaCel = api.melhorPergaminho(ch, 8, new Set(), 0.2);
  assert.equal(escolhaCel.item.id, biblioteca.id, "Celestial: protege os 4 arcanos");
  assert.equal(escolhaCel.protege, true);
  const escolhaArc = api.melhorPergaminho(ch, 7, new Set(), 0.25);
  assert.equal(escolhaArc.item.id, supremo.id, "Arcano: Supremo (+50%) vence a proteção");
});

teste("missões: resgata diária e semanal prontas, uma por chamada", async () => {
  let daily = [{ period: "d", slot: 0, title: "Cause dano", done: true, claimed: false },
    { period: "d", slot: 1, title: "Jogue", done: false, claimed: false }];
  let weekly = [{ period: "w", slot: 0, title: "Eventos", done: true, claimed: false }];
  const calls = [];
  const ok = (b) => ({ ok: true, status: 200, json: async () => b });
  const api = carregarEngine({ simular: false, fetch: async (url, op = {}) => {
    if (url.endsWith("/api/missions")) return ok({ daily, weekly });
    if (url.endsWith("/api/missions/claim")) {
      const corpo = JSON.parse(op.body);
      calls.push(corpo);
      const marcar = (l) => l.map((m) => m.period === corpo.period && m.slot === corpo.slot ? { ...m, claimed: true } : m);
      daily = marcar(daily); weekly = marcar(weekly);
      return ok({ missions: { daily, weekly }, message: "ok" });
    }
    return ok({});
  }});
  api.definirSettings(configAuto());
  assert.equal(await api.missoesUm(), true, "primeira pronta resgatada");
  assert.equal(await api.missoesUm(), true, "segunda pronta resgatada");
  assert.equal(await api.missoesUm(), false, "sem prontas, para");
  assert.deepEqual(calls, [{ period: "d", slot: 0 }, { period: "w", slot: 0 }]);
  assert.ok(api.stats.missionResgatadas >= 2);
});

teste("sigilo: melhor passiva da classe vai para a arma Celestial", async () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  const ch = { cls: "warrior", sigils: [{ count: 1, passiveId: 7 }, { count: 1, passiveId: 12 }, { count: 1, passiveId: 3 }],
    items: [{ id: "w1", name: "Katana Celestial", slot: "weapon", equipped: true, passiveSlot: true, passive: 0 }] };
  assert.equal(api.melhorSigilo(ch).passiveId, 12, "guerreiro: Onda de Choque primeiro");
  const archer = { cls: "archer", sigils: [{ count: 1, passiveId: 12 }, { count: 1, passiveId: 10 }] };
  assert.equal(api.melhorSigilo(archer).passiveId, 10, "arqueiro: Salva Celestial primeiro");
  const cleric = { cls: "cleric", sigils: [{ count: 1, passiveId: 13 }, { count: 1, passiveId: 14 }] };
  assert.equal(api.melhorSigilo(cleric).passiveId, 14, "clérigo: Luz Persistente primeiro");
  assert.equal(await api.sigilarUm(ch), true);
  assert.ok(api.plano().some((l) => l.includes("sigilo Onda de Choque")), "engasta o melhor sigilo");
});

teste("duelos: escolhe o adversário vencível e respeita maxRodada", async () => {
  const ok = (b) => ({ ok: true, status: 200, json: async () => b });
  const me = { maxHp: 1e5, atk: 5e4, def: 2e4, aspd: 30, crit: 60, critDmg: 24 };
  const forte = { maxHp: 5e5, atk: 9e5, def: 4e4, aspd: 30, crit: 60, critDmg: 24 };
  const fraco = { maxHp: 1e3, atk: 100, def: 10, aspd: 1, crit: 5, critDmg: 0 };
  const duelos = { state: { energy: 100, energyCost: 20, honor: 400, refreshFreeIn: 60 },
    opponents: [{ userId: "a", name: "Forte", winGain: 100 }, { userId: "b", name: "Fraco", winGain: 90 }], history: [] };
  const api = carregarEngine({ fetch: async (url) => {
    if (url.endsWith("/api/duels")) return ok(duelos);
    if (url.includes("/inspect/a")) return ok({ me: { stats: me }, opp: { stats: forte } });
    if (url.includes("/inspect/b")) return ok({ me: { stats: me }, opp: { stats: fraco } });
    return ok({});
  }});
  api.definirSettings(configAuto({ duels: { ligado: true, maxRodada: 1, minChance: 55, refreshGratis: true } }));
  assert.equal(await api.duelosUm({ cls: "warrior", stats: me }), true);
  assert.ok(api.plano().some((l) => l.startsWith("duelo vs Fraco")), api.plano().join(" | "));
  assert.equal(await api.duelosUm({ cls: "warrior", stats: me }), false, "maxRodada=1");
});

teste("peça do melhor conjunto do laboratório não vira material", () => {
  const api = carregarEngine();
  api.definirSettings(configAuto());
  api.definirBuild({ atual: { power: 100, ids: ["eq"] }, melhor: { power: 120, ids: ["eq", "x"] } });
  assert.equal(api.protegidoPeloBuild({ id: "x" }), true);
  assert.equal(api.protegidoPeloBuild({ id: "y" }), false);
  api.definirBuild({ atual: { power: 100 }, melhor: { power: 100.1, ids: ["x"] } });
  assert.equal(api.protegidoPeloBuild({ id: "x" }), false, "só protege se o conjunto for melhor");
});

let falhas = 0;
for (const t of testes) {
  try {
    await t.fn();
    console.log(`  ✓ ${t.nome}`);
  } catch (e) {
    falhas += 1;
    console.error(`  ✗ ${t.nome}`);
    console.error(`    ${e.message}`);
  }
}

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam.\n`);
  process.exit(1);
}
console.log(`\n${testes.length} teste(s) do modo automático concluídos.\n`);
