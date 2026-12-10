// The mountain pass: nine connected regions carved from one seed.
// A room per region, corridors chaining 1..9, gates that need gear, and the
// items, clue, monsters and quest target the seed places.

import { rollInt, rollPick, rollShuffle, rollChance } from './rng.js';
import { GEAR, GATES, REGION_NAMES, makeQuest } from './quest.js';

export const MAP_W = 59;
export const MAP_H = 28;

/** Monster kinds, by how deep in the pass they live. */
const MONSTER_KINDS = [
  { glyph: 'r', name: 'rock-mite', hp: 4, dmg: 2, regions: [1, 2, 3] },
  { glyph: 'g', name: 'ridge-goat', hp: 6, dmg: 3, regions: [2, 3, 4] },
  { glyph: 'w', name: 'wind-wisp', hp: 5, dmg: 3, regions: [4, 5, 6] },
  { glyph: 's', name: 'snow-stalker', hp: 9, dmg: 4, regions: [6, 7, 8] },
  { glyph: 'B', name: 'pale beast', hp: 14, dmg: 5, regions: [9] },
];

/** Region block bounds: 3x3 blocks over the map. */
function regionBlock(region) {
  const col = (region - 1) % 3;
  const row = Math.floor((region - 1) / 3);
  const x0 = col === 0 ? 1 : col === 1 ? 21 : 41;
  const x1 = col === 0 ? 19 : col === 1 ? 39 : 57;
  const y0 = row === 0 ? 1 : row === 1 ? 10 : 19;
  const y1 = row === 0 ? 8 : row === 1 ? 17 : 26;
  return { x0, x1, y0, y1 };
}

function key(x, y) { return `${x},${y}`; }

/** Carve an L-shaped corridor between two points. Returns its tiles, in order. */
function carveCorridor(tiles, x0, y0, x1, y1, rng) {
  return carvePath(tiles, [[x0, y0], [x1, y1]], rng);
}

/**
 * Carve a corridor through waypoints, one L-shaped leg per pair, and return
 * every tile it carved, in order. A leg's horizontal and vertical order is
 * the generator's coin flip, as in carveCorridor.
 */
function carvePath(tiles, points, rng) {
  const path = [[points[0][0], points[0][1]]];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    let x = x0;
    let y = y0;
    const horizFirst = rng() < 0.5;
    const stepX = () => { x += Math.sign(x1 - x); tiles[y][x] = '.'; path.push([x, y]); };
    const stepY = () => { y += Math.sign(y1 - y); tiles[y][x] = '.'; path.push([x, y]); };
    if (horizFirst) { while (x !== x1) stepX(); while (y !== y1) stepY(); }
    else { while (y !== y1) stepY(); while (x !== x1) stepX(); }
  }
  return path;
}

/** A random floor tile inside a region's block. */
function randomFloorIn(rng, tiles, region) {
  const b = regionBlock(region);
  for (let tries = 0; tries < 60; tries++) {
    const x = rollInt(rng, b.x0 + 1, b.x1 - 1);
    const y = rollInt(rng, b.y0 + 1, b.y1 - 1);
    if (tiles[y][x] === '.') return { x, y };
  }
  return { x: Math.floor((b.x0 + b.x1) / 2), y: Math.floor((b.y0 + b.y1) / 2) };
}

/** Generate the whole pass from a seed string. */
export function generateWorld(seedText) {
  const rng = (function () {
    // Local import-free copy of the seeded generator's shape, built here so
    // world generation needs only the seed text.
    let state = 0;
    for (let i = 0; i < seedText.length; i++) {
      state = (Math.imul(state ^ seedText.charCodeAt(i), 0x27d4eb2d) >>> 0) ^ (state >>> 15);
    }
    return function next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();

  const quest = makeQuest(rng);
  const tiles = [];
  for (let y = 0; y < MAP_H; y++) tiles.push(new Array(MAP_W).fill('#'));
  const regionOf = [];
  for (let y = 0; y < MAP_H; y++) regionOf.push(new Array(MAP_W).fill(0));
  for (let r = 1; r <= 9; r++) {
    const b = regionBlock(r);
    for (let y = b.y0; y <= b.y1; y++) {
      for (let x = b.x0; x <= b.x1; x++) regionOf[y][x] = r;
    }
  }

  // One room per region, inset by one tile from its block so a corridor
  // never leaks into a neighbouring region through a room's edge: the gap
  // columns and rows between blocks stay wall except where a corridor
  // crosses them, and each gate on that crossing cannot be walked around.
  const centers = {};
  for (let r = 1; r <= 9; r++) {
    const b = regionBlock(r);
    const rx0 = rollInt(rng, b.x0 + 1, b.x0 + 2);
    const ry0 = b.y0 + 1;
    const rx1 = rollInt(rng, b.x1 - 4, b.x1 - 2);
    const ry1 = rollInt(rng, b.y1 - 2, b.y1 - 1);
    for (let y = ry0; y <= ry1; y++) {
      for (let x = rx0; x <= rx1; x++) tiles[y][x] = '.';
    }
    centers[r] = { x: Math.floor((rx0 + rx1) / 2), y: Math.floor((ry0 + ry1) / 2) };
  }
  const chainPaths = {};
  for (let r = 1; r < 9; r++) {
    const from = centers[r];
    const to = centers[r + 1];
    if (r === 3 || r === 6) {
      // Diagonal links (3->4, 6->7) cross the gap row between the bands,
      // never through the region that sits below the start: down to the gap
      // row, across it, then down into the next region.
      const gapY = r === 3 ? 9 : 18;
      chainPaths[r] = carvePath(tiles, [[from.x, from.y], [from.x, gapY], [to.x, gapY], [to.x, to.y]], rng);
    } else {
      chainPaths[r] = carveCorridor(tiles, from.x, from.y, to.x, to.y, rng);
    }
  }

  // Decorative walkable terrain, by region theme.
  const decor = { 2: '"', 3: ',', 4: ',', 5: '*', 7: '~', 9: '*' };
  for (let r = 1; r <= 9; r++) {
    const ch = decor[r];
    if (!ch) continue;
    const b = regionBlock(r);
    for (let i = 0; i < 14; i++) {
      const x = rollInt(rng, b.x0, b.x1);
      const y = rollInt(rng, b.y0, b.y1);
      if (tiles[y][x] === '.') tiles[y][x] = ch;
    }
  }

  // Gates: one guarded tile where the chain corridor crosses into regions
  // 5, 6 and 8 — the first corridor tile inside the new region's block, the
  // only way across, so the gear it names is truly required.
  const gates = new Map();
  const gateGlyph = { 5: 'I', 6: 'D', 8: 'C' };
  for (const [region, gearId] of Object.entries(GATES)) {
    const r = Number(region);
    const edge = regionBlock(r).x0;
    const path = chainPaths[r - 1];
    const crossing = path.find(([x]) => x >= edge) || path[path.length - 1];
    const [gx, gy] = crossing;
    tiles[gy][gx] = gateGlyph[r];
    gates.set(key(gx, gy), gearId);
  }

  // The trailhead (where the run starts and must end) in region 1.
  const trailhead = { x: centers[1].x, y: centers[1].y };
  tiles[trailhead.y][trailhead.x] = 'H';

  // Gear: each piece placed before the gate or danger it answers.
  const gearSpots = [
    ['torch', 2], ['cloak', 3], ['lantern', 3], ['crampons', 4],
    ['rations', 2], ['rations', 5], ['rations', 7], ['rope', 7], ['pick', 6],
  ];
  const items = [];
  for (const [gearId, region] of gearSpots) {
    const spot = randomFloorIn(rng, tiles, region);
    if (tiles[spot.y][spot.x] === '.') {
      tiles[spot.y][spot.x] = GEAR[gearId].glyph;
      items.push({ x: spot.x, y: spot.y, gear: gearId });
    }
  }

  // The true clue: a carved stone in region 3.
  const clueSpot = randomFloorIn(rng, tiles, quest.clueRegion);
  tiles[clueSpot.y][clueSpot.x] = 'i';
  const clue = { x: clueSpot.x, y: clueSpot.y };

  // The quest target in region 9.
  const targetSpot = randomFloorIn(rng, tiles, 9);
  tiles[targetSpot.y][targetSpot.x] = quest.targetGlyph;
  const target = { x: targetSpot.x, y: targetSpot.y, glyph: quest.targetGlyph };

  // Monsters: 2-4 per region, kinds that belong there.
  const monsters = [];
  for (let r = 1; r <= 9; r++) {
    const kinds = MONSTER_KINDS.filter((m) => m.regions.includes(r));
    const count = rollInt(rng, 2, 3) + (r >= 7 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const kind = rollPick(rng, kinds);
      const spot = randomFloorIn(rng, tiles, r);
      if (spot.x === trailhead.x && spot.y === trailhead.y) continue;
      monsters.push({
        x: spot.x, y: spot.y, glyph: kind.glyph, name: kind.name,
        hp: kind.hp, maxHp: kind.hp, dmg: kind.dmg, region: r,
      });
    }
  }

  return {
    seed: seedText, rng, quest, tiles, regionOf, centers, gates,
    items, clue, target, monsters, trailhead,
    changed: false, storm: false, rubble: [],
  };
}

/** What region a tile belongs to (0 outside the nine blocks). */
export function regionAt(world, x, y) {
  if (y < 0 || y >= MAP_H || x < 0 || x >= MAP_W) return 0;
  return world.regionOf[y][x];
}

/** The tile character at a position ('#' outside the map). */
export function tileAt(world, x, y) {
  if (y < 0 || y >= MAP_H || x < 0 || x >= MAP_W) return '#';
  return world.tiles[y][x];
}

/** Whether a tile is walkable floor (any walkable terrain or a gate). */
export function isFloor(world, x, y) {
  const t = tileAt(world, x, y);
  return t !== '#';
}

/** Whether the player may step onto a tile with the gear they carry. */
export function canEnter(world, x, y, gearSet) {
  const t = tileAt(world, x, y);
  if (t === '#') return { ok: false, why: 'Solid rock.' };
  if (t === 'X') return { ok: false, why: 'Rockfall blocks the way. Clear it with the pick (X).' };
  const gateGear = world.gates.get(key(x, y));
  if (gateGear && !gearSet.has(gateGear)) {
    const need = GEAR[gateGear].name;
    return { ok: false, why: `The way is shut — you need ${need} (${GEAR[gateGear].glyph}).` };
  }
  return { ok: true };
}

/** The monster standing on a tile, if any. */
export function monsterAt(world, x, y) {
  return world.monsters.find((m) => m.x === x && m.y === y) || null;
}

/** The item lying on a tile, if any. */
export function itemAt(world, x, y) {
  return world.items.find((it) => it.x === x && it.y === y) || null;
}

/** Wander every monster one step (never onto the player, never through rock). */
export function wanderMonsters(world, player, rng) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const m of world.monsters) {
    if (!rollChance(rng, 0.5)) continue;
    const [dx, dy] = rollPick(rng, dirs);
    const nx = m.x + dx;
    const ny = m.y + dy;
    if (nx === player.x && ny === player.y) continue;
    if (!isFloor(world, nx, ny)) continue;
    if (monsterAt(world, nx, ny)) continue;
    m.x = nx;
    m.y = ny;
  }
}

/**
 * The pass changes on the way back: rockfall blocks the old trail, a new
 * shortcut opens, and a snowstorm closes in. Called once, when the quest
 * is settled.
 */
export function changePass(world, rng) {
  if (world.changed) return [];
  world.changed = true;
  world.storm = true;
  const notes = [];
  // Rockfall: block three corridor tiles between regions 6 and 7.
  const c6 = world.centers[6];
  const c7 = world.centers[7];
  const midX = Math.floor((c6.x + c7.x) / 2);
  const placed = [];
  for (const [x, y] of [[midX, c6.y], [midX, c6.y + 1], [midX + 1, c6.y]]) {
    if (world.tiles[y] && world.tiles[y][x] === '.') {
      world.tiles[y][x] = 'X';
      placed.push({ x, y });
    }
  }
  world.rubble = placed;
  if (placed.length > 0) notes.push(`ROCKFALL! The old trail is blocked (${placed.length} tiles of rubble).`);
  // A new shortcut opens between regions 3 and 7, down the gap row so it
  // cuts no region's room and no gate.
  const c3 = world.centers[3];
  carvePath(world.tiles, [[c3.x, c3.y], [c3.x, 9], [c7.x, 9], [c7.x, c7.y]], rng);
  notes.push('A fresh goat-track opens between regions 3 and 7 — a shortcut home.');
  notes.push('A snowstorm closes in. Sight shrinks; the pass feels different.');
  // Fresh creatures move into the changed pass.
  for (let i = 0; i < 3; i++) {
    const spot = randomFloorIn(rng, world.tiles, rollPick(rng, [4, 5, 6]));
    const kind = rollPick(rng, MONSTER_KINDS.filter((m) => m.regions.includes(5)));
    world.monsters.push({
      x: spot.x, y: spot.y, glyph: kind.glyph, name: kind.name,
      hp: kind.hp, maxHp: kind.hp, dmg: kind.dmg, region: 5,
    });
  }
  return notes;
}

/** Region name for a region number. */
export function regionName(region) {
  return REGION_NAMES[region - 1] || 'Beyond the pass';
}
