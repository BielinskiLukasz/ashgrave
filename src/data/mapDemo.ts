import type { Terrain } from "@/engine/combat";

export type DemoProvince = {
  id: string;
  name: string;
  terrain: Terrain;
  production: { gold: number; people: number; supplies: number };
  developmentLevel: number;
  position: { x: number; y: number };
  neighbors: string[];
  /** Przykładowy stan mid-game (demo layoutu mapy). */
  demoOwner: "faction_red" | "faction_blue" | "faction_green" | null;
  demoArmy?: { INFANTRY: number; CAVALRY: number; ARCHERS: number; COMMANDER: number };
};

export const DEMO_FACTIONS: Record<
  string,
  { name: string; color: string; emblem: string }
> = {
  faction_red: { name: "Zakon Popiołu", color: "#c0453f", emblem: "✚" },
  faction_blue: { name: "Straż Żelaznej Bramy", color: "#5b7fb5", emblem: "▲" },
  faction_green: { name: "Klan bagien", color: "#7fa05a", emblem: "✦" },
};

export const MAP_VIEW_BOX = { width: 1200, height: 720 };

export const DEMO_PROVINCES: DemoProvince[] = [
  {
    id: "prov_01",
    name: "Żelazna Brama",
    terrain: "FORTRESS",
    production: { gold: 3, people: 2, supplies: 2 },
    developmentLevel: 1,
    position: { x: 140, y: 120 },
    neighbors: ["prov_02", "prov_06"],
    demoOwner: "faction_red",
    demoArmy: { INFANTRY: 3, CAVALRY: 1, ARCHERS: 2, COMMANDER: 1 },
  },
  {
    id: "prov_02",
    name: "Popieliste Pole",
    terrain: "PLAINS",
    production: { gold: 2, people: 2, supplies: 1 },
    developmentLevel: 1,
    position: { x: 400, y: 100 },
    neighbors: ["prov_01", "prov_03", "prov_07"],
    demoOwner: "faction_red",
  },
  {
    id: "prov_03",
    name: "Ciemny Las",
    terrain: "FOREST",
    production: { gold: 1, people: 3, supplies: 2 },
    developmentLevel: 1,
    position: { x: 660, y: 120 },
    neighbors: ["prov_02", "prov_04", "prov_08"],
    demoOwner: null,
  },
  {
    id: "prov_04",
    name: "Kamienne Szczyty",
    terrain: "MOUNTAINS",
    production: { gold: 2, people: 1, supplies: 3 },
    developmentLevel: 1,
    position: { x: 900, y: 100 },
    neighbors: ["prov_03", "prov_05", "prov_09"],
    demoOwner: "faction_green",
  },
  {
    id: "prov_05",
    name: "Bagno Szeptów",
    terrain: "SWAMP",
    production: { gold: 1, people: 1, supplies: 2 },
    developmentLevel: 1,
    position: { x: 1100, y: 150 },
    neighbors: ["prov_04", "prov_09"],
    demoOwner: "faction_green",
  },
  {
    id: "prov_06",
    name: "Złota Równina",
    terrain: "PLAINS",
    production: { gold: 3, people: 2, supplies: 2 },
    developmentLevel: 2,
    position: { x: 250, y: 280 },
    neighbors: ["prov_01", "prov_07", "prov_10"],
    demoOwner: "faction_red",
  },
  {
    id: "prov_07",
    name: "Czarna Twierdza",
    terrain: "FORTRESS",
    production: { gold: 2, people: 2, supplies: 3 },
    developmentLevel: 1,
    position: { x: 510, y: 260 },
    neighbors: ["prov_02", "prov_06", "prov_08", "prov_11"],
    demoOwner: "faction_blue",
    demoArmy: { INFANTRY: 2, CAVALRY: 0, ARCHERS: 3, COMMANDER: 1 },
  },
  {
    id: "prov_08",
    name: "Wioska Karny",
    terrain: "PLAINS",
    production: { gold: 2, people: 2, supplies: 1 },
    developmentLevel: 1,
    position: { x: 790, y: 280 },
    neighbors: ["prov_03", "prov_07", "prov_09", "prov_12"],
    demoOwner: null,
  },
  {
    id: "prov_09",
    name: "Mroźna Przełęcz",
    terrain: "MOUNTAINS",
    production: { gold: 2, people: 1, supplies: 3 },
    developmentLevel: 1,
    position: { x: 1060, y: 280 },
    neighbors: ["prov_04", "prov_05", "prov_08", "prov_13", "prov_14"],
    demoOwner: "faction_green",
  },
  {
    id: "prov_10",
    name: "Trawiasta Nizina",
    terrain: "PLAINS",
    production: { gold: 2, people: 2, supplies: 1 },
    developmentLevel: 1,
    position: { x: 140, y: 440 },
    neighbors: ["prov_06", "prov_11", "prov_15"],
    demoOwner: "faction_red",
  },
  {
    id: "prov_11",
    name: "Stary Most",
    terrain: "PLAINS",
    production: { gold: 2, people: 1, supplies: 2 },
    developmentLevel: 1,
    position: { x: 420, y: 420 },
    neighbors: ["prov_07", "prov_10", "prov_12", "prov_16"],
    demoOwner: "faction_blue",
  },
  {
    id: "prov_12",
    name: "Bagienne Złomy",
    terrain: "SWAMP",
    production: { gold: 1, people: 2, supplies: 1 },
    developmentLevel: 1,
    position: { x: 690, y: 440 },
    neighbors: ["prov_08", "prov_11", "prov_13", "prov_17"],
    demoOwner: null,
  },
  {
    id: "prov_13",
    name: "Wzgórze Wron",
    terrain: "FOREST",
    production: { gold: 1, people: 2, supplies: 2 },
    developmentLevel: 1,
    position: { x: 960, y: 420 },
    neighbors: ["prov_09", "prov_12", "prov_14", "prov_17"],
    demoOwner: null,
  },
  {
    id: "prov_14",
    name: "Kamienny Krąg",
    terrain: "MOUNTAINS",
    production: { gold: 1, people: 1, supplies: 3 },
    developmentLevel: 1,
    position: { x: 1130, y: 480 },
    neighbors: ["prov_09", "prov_13", "prov_18"],
    demoOwner: null,
  },
  {
    id: "prov_15",
    name: "Rzeka Popiołów",
    terrain: "PLAINS",
    production: { gold: 3, people: 3, supplies: 2 },
    developmentLevel: 1,
    position: { x: 280, y: 600 },
    neighbors: ["prov_10", "prov_16"],
    demoOwner: "faction_red",
  },
  {
    id: "prov_16",
    name: "Północny Przystań",
    terrain: "FORTRESS",
    production: { gold: 2, people: 2, supplies: 2 },
    developmentLevel: 2,
    position: { x: 560, y: 580 },
    neighbors: ["prov_11", "prov_15", "prov_17"],
    demoOwner: "faction_blue",
  },
  {
    id: "prov_17",
    name: "Solne Błota",
    terrain: "SWAMP",
    production: { gold: 1, people: 1, supplies: 2 },
    developmentLevel: 1,
    position: { x: 830, y: 600 },
    neighbors: ["prov_12", "prov_13", "prov_16", "prov_18"],
    demoOwner: null,
  },
  {
    id: "prov_18",
    name: "Ostatni Posterun",
    terrain: "FORTRESS",
    production: { gold: 3, people: 1, supplies: 3 },
    developmentLevel: 1,
    position: { x: 1090, y: 620 },
    neighbors: ["prov_14", "prov_17"],
    demoOwner: null,
  },
];

export type MapVariant = {
  players: "3" | "4";
  activeKeyProvinceIds: string[];
  defaultK: number;
  defaultN: number;
  startingProvinces: number;
};

export const MAP_VARIANTS: MapVariant[] = [
  {
    players: "3",
    activeKeyProvinceIds: ["prov_01", "prov_03", "prov_04", "prov_09", "prov_13", "prov_15"],
    defaultK: 4,
    defaultN: 6,
    startingProvinces: 4,
  },
  {
    players: "4",
    activeKeyProvinceIds: [
      "prov_01",
      "prov_03",
      "prov_04",
      "prov_07",
      "prov_09",
      "prov_13",
      "prov_15",
      "prov_18",
    ],
    defaultK: 5,
    defaultN: 8,
    startingProvinces: 3,
  },
];

export const TERRAIN_FILL: Record<Terrain, string> = {
  PLAINS: "#3c4a35",
  FOREST: "#24402c",
  MOUNTAINS: "#3a3f4b",
  SWAMP: "#2c4447",
  FORTRESS: "#4a3a2a",
};
