"use strict";

/*
 * RiftStream AutoFarm - laboratorio de build (roda na pagina do jogo).
 * Modelo conferido contra /api/me/character:
 *   dano    = ataque x velocidade x (1 + critico x (0,75 + dano critico))
 *   vida ef = vida x (1 + 4 x defesa / 100)
 *   FC      ~ raiz(dano x vida efetiva)   (mesma conta do ranking)
 */

(() => {
  if (window.RSAFBuild) return;
  window.RSAFBuild = true;

  const SETS = window.RSAF_SETS || {};
  const SLOTS = ["weapon", "helmet", "armor", "ring"];
  const SLOT_NOME = { weapon: "arma", helmet: "elmo", armor: "armadura", ring: "anel" };
  const RARIDADE = ["Comum", "Incomum", "Raro", "Epico", "Lendario", "Evento", "Imortal", "Arcano", "Celestial"];

  const CLS = {
    warrior: { base: { hp: 120, atk: 9, def: 4, aspd: 0.95 }, growth: { hp: 19, atk: 1.6, def: 1.1 } },
    cleric: { base: { hp: 85, atk: 6, def: 2, aspd: 0.8 }, growth: { hp: 9, atk: 1.1, def: 0.5 } },
    archer: { base: { hp: 70, atk: 11, def: 1.5, aspd: 1.1 }, growth: { hp: 8, atk: 1.9, def: 0.4 } }
  };

  const HF = [1, 1.6, 2.4, 3.5, 5, 7.5];
  const BF = [1, 2, 3.5, 6, 9, 14];
  const QF = { atk: 1.5, crit: 0.8, spd: 0.8 };
  const GEM_SLOT = { weapon: 0, helmet: 1, armor: 1, ring: 2 };
  const GEM_ROLL = {
    ruby: { s: ["atk", "hp", "atk"], s2: ["hp", "atk", "hp"] },
    sapphire: { s: ["spd", "def", "hp"], s2: ["def", "spd", "def"] },
    topaz: { s: ["crit", "atk", "crit"], s2: ["atk", "crit", "spd"] },
    emerald: { s: ["hp", "spd", "def"], s2: ["spd", "hp", "hp"] },
    amethyst: { s: ["def", "crit", "spd"], s2: ["crit", "def", "atk"] }
  };

  function parseBonus(s) {
    const out = { atk: 0, hp: 0, def: 0, vel: 0, crit: 0 };
    for (const part of String(s || "").split(",")) {
      const m = part.match(/([+-]?\d+(?:[.,]\d+)?)\s*%\s*([A-Za-z\u00C0-\u00FF.]+)/);
      if (!m) continue;
      const v = Number(m[1].replace(",", "."));
      const k = m[2].toLowerCase();
      if (k.startsWith("atk") || k.startsWith("ataque")) out.atk += v;
      else if (k.startsWith("vid") || k.startsWith("hp")) out.hp += v;
      else if (k.startsWith("def")) out.def += v;
      else if (k.startsWith("vel")) out.vel += v;
      else if (k.startsWith("cr")) out.crit += v;
    }
    return out;
  }

  // Gema de inventario nao tem atributo sorteado: estima pelo nivel do item.
  function gemEstimada(g, slot, itemLevel) {
    if (g.stat) return g;
    const t = Number(g.tier) || 1;
    const grp = GEM_SLOT[slot] ?? 1;
    const z = GEM_ROLL[g.type] || GEM_ROLL.ruby;
    const mk = (st) => {
      if (st === "hp" || st === "def") return { stat: st, value: 10 * HF[t - 1], pct: true };
      const n = QF[st] * BF[t - 1] * (1 + (Number(itemLevel) || 20) / 60);
      return { stat: st, value: Math.max(1, Math.round(n)), pct: false };
    };
    const a = mk(z.s[grp]);
    const b = t >= 5 ? mk(z.s2[grp]) : null;
    return {
      type: g.type, tier: t, stat: a.stat, value: a.value, pct: a.pct,
      stat2: b ? b.stat : null, value2: b ? b.value : 0, pct2: b ? b.pct : false
    };
  }

  function calc(ch, items, gems) {
    const cls = CLS[ch.cls] || CLS.warrior;
    const lv = Math.max(1, Number(ch.level) || 1);
    const sl = ch.statLevels || {};
    const base = {
      hp: cls.base.hp + cls.growth.hp * (lv - 1) + (sl.vit || 0) * 10,
      atk: cls.base.atk + cls.growth.atk * (lv - 1) + (sl.str || 0) * 1.5,
      def: cls.base.def + cls.growth.def * (lv - 1) + (sl.def || 0) * 0.8,
      aspd: cls.base.aspd * (1 + (sl.agi || 0) * 0.02),
      crit: 5 + (sl.luk || 0) * 0.4
    };
    const flat = { atk: 0, def: 0, hp: 0, crit: 0, spd: 0 };
    for (const it of items) for (const k of ["atk", "def", "hp", "crit", "spd"]) flat[k] += Number(it[k]) || 0;
    const pct = { atk: 0, def: 0, hp: 0 };
    for (const g of gems) {
      if (!g) continue;
      const add = (stat, val, isPct) => {
        if (isPct) { if (stat in pct) pct[stat] += val / 1000; }
        else if (stat in flat) flat[stat] += val;
      };
      add(g.stat, Number(g.value) || 0, !!g.pct);
      if (g.stat2) add(g.stat2, Number(g.value2) || 0, !!g.pct2);
    }
    const counts = {};
    for (const it of items) if (it.set) counts[it.set] = (counts[it.set] || 0) + 1;
    const set = { atk: 1, hp: 1, def: 1, vel: 0, crit: 0 };
    for (const [id, n] of Object.entries(counts)) {
      const def = SETS[id];
      if (!def) continue;
      for (const tier of n >= 3 ? ["b2", "b3"] : n >= 2 ? ["b2"] : []) {
        const b = parseBonus(def[tier]);
        set.atk *= 1 + b.atk / 100;
        set.hp *= 1 + b.hp / 100;
        set.def *= 1 + b.def / 100;
        set.vel += b.vel;
        set.crit += b.crit;
      }
    }
    const atk = (base.atk + flat.atk) * (1 + 0.015 * (sl.str || 0)) * (1 + pct.atk) * set.atk;
    const hp = (base.hp + flat.hp) * (1 + 0.015 * (sl.vit || 0)) * (1 + pct.hp) * set.hp;
    const def = (base.def + flat.def) * (1 + 0.015 * (sl.def || 0)) * (1 + pct.def) * set.def;
    const aspd = base.aspd * (1 + (flat.spd + set.vel) / 100);
    const critRaw = base.crit + flat.crit + set.crit;
    const crit = Math.min(60, critRaw);
    const critDmg = Math.max(0, critRaw - 60) * 0.03;
    const dps = atk * aspd * (1 + (crit / 100) * (0.75 + critDmg));
    const ehp = hp * (1 + 4 * def / 100);
    return {
      atk, hp, def, aspd, crit, critDmg, dps, ehp,
      power: 0.398 * Math.sqrt(dps * ehp)
    };
  }

  const chaveGema = (g) => `${g.type}|${g.tier}|${g.value}|${g.stat}|${g.value2}|${g.stat2}`;
  const socketsDe = (items) => {
    const out = [];
    for (const it of items) {
      for (let i = 0; i < (Number(it.sockets) || 0); i++) {
        out.push({ slot: it.slot, itemLevel: it.itemLevel, itemId: it.id });
      }
    }
    return out;
  };

  function poolGemas(ch, equipados) {
    const unicas = [];
    for (const it of equipados) for (const g of it.gems || []) unicas.push({ ...g, _src: it.id });
    const inventario = [];
    for (const g of ch.gems || []) {
      const n = Math.min(24, Number(g.count) || 0);
      if (n > 0 && GEM_ROLL[g.type]) inventario.push({ tipo: g.type, tier: Number(g.tier) || 1, n });
    }
    return { unicas, inventario };
  }

  // Sobe a colina a partir do engaste atual: troca gemas entre encaixes e usa
  // o estoque ate nao existir movimento que aumente o FC.
  function melhoresGemas(ch, items, inicio) {
    const sockets = socketsDe(items);
    let gems = inicio.slice(0, sockets.length);
    while (gems.length < sockets.length) gems.push(null);
    let atual = calc(ch, items, gems);
    const { inventario } = poolGemas(ch, items);
    // Um clone por gema disponivel, limitado ao numero de encaixes: o estoque
    // nao pode ser usado duas vezes no mesmo plano.
    const estoque = [];
    for (const x of inventario) {
      for (let k = 0; k < Math.min(x.n, sockets.length); k++) {
        estoque.push({ _inv: true, tipo: x.tipo, tier: x.tier });
      }
    }
    let movimentos = 0;
    for (let volta = 0; volta < 40; volta++) {
      let melhor = null;
      const emUso = new Set(gems.filter(Boolean).map(chaveGema));
      for (let i = 0; i < sockets.length; i++) {
        const velha = gems[i];
        const opcoes = [];
        for (const g of gems) if (g && (!velha || chaveGema(g) !== chaveGema(velha))) opcoes.push(g);
        for (const e of estoque) opcoes.push({ ...gemEstimada({ type: e.tipo, tier: e.tier }, sockets[i].slot, sockets[i].itemLevel), _inv: true });
        const vistos = new Set();
        for (const g of opcoes) {
          if (!g || vistos.has(chaveGema(g))) continue;
          vistos.add(chaveGema(g));
          const teste = gems.slice();
          teste[i] = g;
          if (emUso.has(chaveGema(g))) {
            const j = teste.findIndex((x, xi) => xi !== i && x && chaveGema(x) === chaveGema(g));
            if (j >= 0) teste[j] = velha || null;
          }
          const s = calc(ch, items, teste);
          if (!melhor || s.power > melhor.power) melhor = { power: s.power, gems: teste, gem: g, velha, i };
        }
      }
      if (!melhor || melhor.power <= atual.power + 1) break;
      gems = melhor.gems;
      atual = { power: melhor.power };
      movimentos++;
      if (melhor.gem?._inv) {
        const k = estoque.findIndex((e) => e.tipo === melhor.gem.type && e.tier === melhor.gem.tier);
        if (k >= 0) estoque.splice(k, 1);
      }
      if (melhor.velha?._inv) estoque.push({ _inv: true, tipo: melhor.velha.type, tier: melhor.velha.tier });
    }
    return { power: calc(ch, items, gems).power, stats: calc(ch, items, gems), gems, movimentos };
  }

  function equipadosDe(ch) {
    return SLOTS.map((s) => (ch.items || []).find((i) => i.equipped && i.slot === s)).filter(Boolean);
  }

  function nomesConjuntos(items) {
    const c = {};
    for (const it of items) if (it.set) c[it.set] = (c[it.set] || 0) + 1;
    return Object.entries(c).map(([id, n]) => `${(SETS[id] && SETS[id].n) || id} ${n}/3`);
  }

  function candidatos(ch, equipados) {
    const maxLv = Math.max(0, ...equipados.map((i) => Number(i.itemLevel) || 0));
    const contagem = {};
    for (const it of ch.items || []) if (it.set) contagem[it.set] = (contagem[it.set] || 0) + 1;
    const porSlot = {};
    for (const s of SLOTS) {
      porSlot[s] = (ch.items || []).filter((i) =>
        i.slot === s && (!i.classReq || i.classReq === ch.cls) &&
        (i.equipped || i.rarity >= 6 || (i.set && contagem[i.set] >= 2) ||
          Number(i.itemLevel) >= maxLv - 60)
      );
      porSlot[s].sort((a, b) =>
        calc(ch, [b], b.gems || []).power - calc(ch, [a], a.gems || []).power);
      porSlot[s] = porSlot[s].slice(0, 7);
    }
    return porSlot;
  }

  function analisar(ch) {
    if (!ch || !Array.isArray(ch.items)) return null;
    const atualItens = equipadosDe(ch);
    if (!atualItens.length) return null;
    const atualGems = atualItens.flatMap((i) => i.gems || []);
    const atual = calc(ch, atualItens, atualGems);
    const plano = melhoresGemas(ch, atualItens, atualGems);
    const porSlot = candidatos(ch, atualItens);

    const combos = [];
    for (const w of porSlot.weapon) for (const h of porSlot.helmet)
      for (const a of porSlot.armor) for (const r of porSlot.ring) {
        const items = [w, h, a, r];
        const gems = items.flatMap((i) => i.gems || []);
        combos.push({ items, gems, power: calc(ch, items, gems).power });
      }
    combos.sort((x, y) => y.power - x.power);
    const top = [];
    for (const c of combos.slice(0, 8)) {
      const o = melhoresGemas(ch, c.items, c.gems);
      top.push({
        power: o.power,
        bruto: c.power,
        itens: c.items.map((i) => i.name),
        ids: c.items.map((i) => i.id),
        sets: nomesConjuntos(c.items),
        sockets: c.items.reduce((n, i) => n + (Number(i.sockets) || 0), 0)
      });
    }
    top.sort((x, y) => y.power - x.power);
    const melhor = top[0] || { power: atual.power, itens: atualItens.map((i) => i.name), ids: atualItens.map((i) => i.id) };
    const anel = atualItens.find((i) => i.slot === "ring") || null;
    const arcano = cenario(ch, "arcane", anel);
    const celestial = cenario(ch, "celestial", anel);
    const gemGanho = plano.power - atual.power;
    const mesmaBuild = (melhor.ids || []).slice().sort().join("|") === atualItens.map((i) => i.id).sort().join("|");
    let proximo = "Build atual e a melhor com o que voce tem. Suba nivel e item level.";
    if (!mesmaBuild && melhor.power > atual.power * 1.002) {
      proximo = `Trocar equipamento: ${melhor.itens.join(" + ")} (+${fmtPct(melhor.power / atual.power - 1)} FC).`;
    } else if (arcano && arcano.power > atual.power * 1.01) {
      proximo = `Set ${arcano.nome} (${arcano.pecas}/3) rende +${fmtPct(arcano.power / atual.power - 1)} FC.`;
    } else if (celestial && celestial.power > atual.power * 1.01) {
      proximo = `Set ${celestial.nome} (${celestial.pecas}/3) rende +${fmtPct(celestial.power / atual.power - 1)} FC.`;
    } else if (gemGanho > atual.power * 0.004) {
      proximo = `Gemas: +${fmtPct(gemGanho / atual.power)} FC com ${plano.movimentos} troca(s) - retirar gema pode quebra-la.`;
    }
    return {
      at: Date.now(),
      nivel: Number(ch.level) || 0,
      atual: {
        power: atual.power, stats: atual,
        itens: atualItens.map((i) => i.name),
        ids: atualItens.map((i) => i.id),
        sets: nomesConjuntos(atualItens),
        sockets: atualItens.reduce((n, i) => n + (Number(i.sockets) || 0), 0)
      },
      gemas: { power: plano.power, ganho: plano.power - atual.power, movimentos: plano.movimentos },
      melhor,
      arcano,
      celestial,
      proximo,
      top
    };
  }

  // Melhor combinacao possivel com um conjunto de um tier (Arcano/Celestial).
  function cenario(ch, tier, anel) {
    const itens = ch.items || [];
    const grupos = {};
    for (const it of itens) {
      const def = it.set && SETS[it.set];
      if (!def || def.r !== tier) continue;
      if (!SLOTS.includes(it.slot)) continue;
      if (it.classReq && it.classReq !== ch.cls) continue;
      (grupos[it.set] = grupos[it.set] || []).push(it);
    }
    let melhor = null;
    for (const [id, lista] of Object.entries(grupos)) {
      const porSlot = {};
      for (const it of lista) {
        if (!porSlot[it.slot] || Number(it.itemLevel) > Number(porSlot[it.slot].itemLevel)) porSlot[it.slot] = it;
      }
      const pecas = SLOTS.filter((s) => s !== "ring" && porSlot[s]).map((s) => porSlot[s]);
      if (pecas.length < 2) continue;
      const items = [...pecas.slice(0, 3), anel].filter(Boolean);
      const gems = items.flatMap((i) => i.gems || []);
      const plano = melhoresGemas(ch, items, gems);
      if (!melhor || plano.power > melhor.power) {
        melhor = {
          power: plano.power,
          nome: SETS[id].n,
          pecas: pecas.length,
          completo: pecas.length >= 3,
          itens: items.map((i) => i.name)
        };
      }
    }
    return melhor;
  }

  function fmtPct(x) {
    const v = Math.abs(Number(x) || 0) * 100;
    return `${v >= 10 ? v.toFixed(0) : v.toFixed(1)}%`;
  }

  window.RSAFBuild = {
    versao: 1,
    calc,
    analisar,
    parseBonus,
    gemEstimada,
    SETS,
    SLOTS,
    SLOT_NOME,
    RARIDADE
  };
  document.dispatchEvent(new CustomEvent("rsaf:build-pronto"));
})();
