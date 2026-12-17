"use strict";

/* Tabela de conjuntos do RiftStream (bundle do jogo).
 * b2/b3 = bonus de 2 e 3 pecas; r = normal/legend/immortal/arcane/celestial. */
window.RSAF_SETS = {
  "berserker": {
    "n": "Fúria do Berserker",
    "c": "warrior",
    "b2": "+12% Ataque",
    "b3": "+15% Vida, +6% Crítico",
    "r": "normal"
  },
  "lunar": {
    "n": "Ordem Lunar",
    "c": "cleric",
    "b2": "+12% Vida, +10% Defesa",
    "b3": "+15% Ataque, +10% Vel.",
    "r": "normal"
  },
  "wind": {
    "n": "Arqueiro do Vento",
    "c": "archer",
    "b2": "+10% Ataque, +5% Vel.",
    "b3": "+6% Crítico, +10% Vel.",
    "r": "normal"
  },
  "volcano": {
    "n": "Titã Vulcânico",
    "c": "warrior",
    "b2": "+15% Ataque, +10% Defesa",
    "b3": "+20% Vida, +12% Ataque, +5% Crítico",
    "r": "legend"
  },
  "reaperset": {
    "n": "Ceifador Espectral",
    "c": "warrior",
    "b2": "+10% Ataque, +6% Crítico",
    "b3": "+20% Ataque, +10% Vel.",
    "r": "legend"
  },
  "dawn": {
    "n": "Serafim da Aurora",
    "c": "cleric",
    "b2": "+18% Vida, +10% Defesa",
    "b3": "+25% Ataque, +12% Vida",
    "r": "legend"
  },
  "abyss": {
    "n": "Arconte do Vazio",
    "c": "cleric",
    "b2": "+15% Ataque, +5% Crítico",
    "b3": "+20% Ataque, +12% Vel.",
    "r": "legend"
  },
  "stellar": {
    "n": "Caçador Estelar",
    "c": "archer",
    "b2": "+12% Ataque, +8% Vel.",
    "b3": "+8% Crítico, +15% Ataque",
    "r": "legend"
  },
  "cosmicvan": {
    "n": "Vanguarda Cósmica",
    "c": "warrior",
    "b2": "+10% Ataque, +8% Defesa",
    "b3": "+15% Vida, +10% Ataque",
    "r": "normal"
  },
  "oracle": {
    "n": "Oráculo Interestelar",
    "c": "cleric",
    "b2": "+12% Vida, +8% Ataque",
    "b3": "+15% Ataque, +10% Vel.",
    "r": "normal"
  },
  "etehunter": {
    "n": "Caçador de Etês",
    "c": "archer",
    "b2": "+10% Ataque, +5% Crítico",
    "b3": "+8% Crítico, +10% Vel.",
    "r": "normal"
  },
  "prism": {
    "n": "Mestre Prismático",
    "c": "archer",
    "b2": "+12% Ataque, +6% Crítico",
    "b3": "+10% Vida, +20% Ataque, +10% Vel.",
    "r": "legend"
  },
  "ember": {
    "n": "Brasa Eterna",
    "c": "warrior",
    "b2": "+20% Vida, +15% Defesa",
    "b3": "+30% Ataque, +25% Vida",
    "r": "immortal"
  },
  "gore": {
    "n": "Carnificina",
    "c": "warrior",
    "b2": "+25% Ataque, +8% Crítico",
    "b3": "+40% Ataque, +15% Vel.",
    "r": "immortal"
  },
  "echo": {
    "n": "Eco Rubro",
    "c": "cleric",
    "b2": "+20% Vida, +15% Ataque",
    "b3": "+35% Ataque, +20% Vel.",
    "r": "immortal"
  },
  "communion": {
    "n": "Comunhão Rubra",
    "c": "cleric",
    "b2": "+25% Vida, +15% Defesa",
    "b3": "+30% Ataque, +25% Vida",
    "r": "immortal"
  },
  "predator": {
    "n": "Predador Carmesim",
    "c": "archer",
    "b2": "+20% Ataque, +8% Crítico",
    "b3": "+30% Ataque, +10% Crítico, +10% Vel.",
    "r": "immortal"
  },
  "tempest": {
    "n": "Tempestade Escarlate",
    "c": "archer",
    "b2": "+20% Ataque, +12% Vel.",
    "b3": "+30% Ataque, +25% Vel.",
    "r": "immortal"
  },
  "chrono": {
    "n": "Cronarca",
    "c": "warrior",
    "b2": "+15% Defesa, +12% Vel.",
    "b3": "+30% Ataque, +20% Vel., +15% Vida",
    "r": "immortal"
  },
  "singular": {
    "n": "Singularidade",
    "c": "warrior",
    "b2": "+25% Ataque, +6% Crítico",
    "b3": "+40% Ataque, +20% Vida, +10% Crítico",
    "r": "immortal"
  },
  "constel": {
    "n": "Constelação",
    "c": "cleric",
    "b2": "+22% Vida, +15% Defesa",
    "b3": "+30% Ataque, +25% Vida, +10% Vel.",
    "r": "immortal"
  },
  "worldtree": {
    "n": "Árvore-Mundo",
    "c": "cleric",
    "b2": "+30% Vida, +10% Ataque",
    "b3": "+40% Vida, +25% Ataque",
    "r": "immortal"
  },
  "luna": {
    "n": "Luar Prateado",
    "c": "archer",
    "b2": "+22% Ataque, +10% Vel.",
    "b3": "+35% Ataque, +8% Crítico, +10% Vel.",
    "r": "immortal"
  },
  "dragon": {
    "n": "Dragão Ancestral",
    "c": "archer",
    "b2": "+20% Ataque, +8% Crítico",
    "b3": "+40% Ataque, +15% Vida, +10% Crítico",
    "r": "immortal"
  },
  "tamer": {
    "n": "Domador de Feras",
    "c": "warrior",
    "b2": "+30% Ataque, +20% Vida",
    "b3": "+55% Ataque, +25% Vida, +15% Vel.",
    "r": "arcane"
  },
  "strongman": {
    "n": "Homem-Forte",
    "c": "warrior",
    "b2": "+35% Vida, +25% Defesa",
    "b3": "+50% Ataque, +40% Vida, +10% Crítico",
    "r": "arcane"
  },
  "illusion": {
    "n": "Ilusionista",
    "c": "cleric",
    "b2": "+30% Vida, +25% Ataque",
    "b3": "+50% Ataque, +30% Vida, +20% Vel.",
    "r": "arcane"
  },
  "fortune": {
    "n": "Madame Cartomante",
    "c": "cleric",
    "b2": "+35% Vida, +20% Defesa",
    "b3": "+55% Vida, +35% Ataque",
    "r": "arcane"
  },
  "trapeze": {
    "n": "Trapezista",
    "c": "archer",
    "b2": "+30% Ataque, +15% Vel.",
    "b3": "+50% Ataque, +12% Crítico, +25% Vel.",
    "r": "arcane"
  },
  "firework": {
    "n": "Pirotécnico",
    "c": "archer",
    "b2": "+30% Ataque, +10% Crítico",
    "b3": "+60% Ataque, +15% Crítico, +15% Vida",
    "r": "arcane"
  },
  "steamknight": {
    "n": "Cavaleiro a Vapor",
    "c": "warrior",
    "b2": "+30% Vida, +20% Defesa",
    "b3": "+45% Ataque, +45% Vida, +10% Vel.",
    "r": "arcane"
  },
  "tesladuel": {
    "n": "Duelista Tesla",
    "c": "warrior",
    "b2": "+32% Ataque, +10% Crítico",
    "b3": "+58% Ataque, +14% Crítico, +20% Vel.",
    "r": "arcane"
  },
  "royalclock": {
    "n": "Relojoeiro Real",
    "c": "cleric",
    "b2": "+32% Vida, +20% Defesa",
    "b3": "+50% Vida, +35% Ataque, +10% Vel.",
    "r": "arcane"
  },
  "etheralch": {
    "n": "Alquimista do Éter",
    "c": "cleric",
    "b2": "+30% Ataque, +25% Vida",
    "b3": "+52% Ataque, +35% Vida, +15% Vel.",
    "r": "arcane"
  },
  "aeronaut": {
    "n": "Aeronauta",
    "c": "archer",
    "b2": "+28% Ataque, +18% Vel.",
    "b3": "+48% Ataque, +10% Crítico, +28% Vel.",
    "r": "arcane"
  },
  "madtinker": {
    "n": "Inventor Louco",
    "c": "archer",
    "b2": "+32% Ataque, +10% Crítico",
    "b3": "+58% Ataque, +16% Crítico, +12% Vida",
    "r": "arcane"
  },
  "obsidian": {
    "n": "Titã de Obsidiana",
    "c": "warrior",
    "b2": "+30% Vida, +30% Defesa",
    "b3": "+45% Ataque, +45% Vida, +15% Defesa",
    "r": "arcane"
  },
  "thunderlord": {
    "n": "Senhor do Trovão",
    "c": "warrior",
    "b2": "+35% Ataque, +10% Crítico",
    "b3": "+60% Ataque, +15% Crítico, +15% Vel.",
    "r": "arcane"
  },
  "seraphgold": {
    "n": "Serafim Dourado",
    "c": "cleric",
    "b2": "+35% Vida, +25% Ataque",
    "b3": "+55% Vida, +40% Ataque, +10% Vel.",
    "r": "arcane"
  },
  "eclipsepriest": {
    "n": "Sacerdote do Eclipse",
    "c": "cleric",
    "b2": "+30% Ataque, +20% Defesa",
    "b3": "+55% Ataque, +30% Vida, +20% Vel.",
    "r": "arcane"
  },
  "auroraborealis": {
    "n": "Aurora Boreal",
    "c": "archer",
    "b2": "+25% Ataque, +20% Vel.",
    "b3": "+45% Ataque, +20% Vel., +20% Vida",
    "r": "arcane"
  },
  "abysshunter": {
    "n": "Caçador Abissal",
    "c": "archer",
    "b2": "+35% Ataque, +12% Crítico",
    "b3": "+60% Ataque, +18% Crítico, +10% Vida",
    "r": "arcane"
  },
  "dojowar": {
    "n": "Shōgun Celestial",
    "c": "warrior",
    "b2": "+40% Vida, +30% Defesa",
    "b3": "+65% Ataque, +50% Vida, +15% Vel.",
    "r": "celestial"
  },
  "dojowar2": {
    "n": "Onikiri",
    "c": "warrior",
    "b2": "+40% Ataque, +12% Crítico",
    "b3": "+72% Ataque, +18% Crítico, +20% Vel.",
    "r": "celestial"
  },
  "dojocle": {
    "n": "Sōhei Celestial",
    "c": "cleric",
    "b2": "+40% Vida, +25% Ataque",
    "b3": "+60% Vida, +45% Ataque, +12% Vel.",
    "r": "celestial"
  },
  "dojocle2": {
    "n": "Onmyōji Celestial",
    "c": "cleric",
    "b2": "+35% Ataque, +25% Defesa",
    "b3": "+65% Ataque, +35% Vida, +25% Vel.",
    "r": "celestial"
  },
  "dojoarc": {
    "n": "Shinobi Celestial",
    "c": "archer",
    "b2": "+35% Ataque, +20% Vel.",
    "b3": "+60% Ataque, +14% Crítico, +30% Vel.",
    "r": "celestial"
  },
  "dojoarc2": {
    "n": "Yabusame Celestial",
    "c": "archer",
    "b2": "+38% Ataque, +14% Crítico",
    "b3": "+68% Ataque, +20% Crítico, +15% Vida",
    "r": "celestial"
  },
  "libcanon": {
    "n": "Cânone Proibido",
    "c": "all",
    "shared": true,
    "b2": "+38% Ataque, +25% Vida",
    "b3": "+66% Ataque, +40% Vida, +12% Crítico, +15% Vel.",
    "r": "celestial"
  }
};
