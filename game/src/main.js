// The game itself: state, turns, and the rules that bind them together.
// One key is one turn. The quest is settled in region 9; the run ends when
// the adventurer walks back to the trailhead — or dies trying.

import {
  generateWorld, regionAt, canEnter, monsterAt, itemAt,
  wanderMonsters, changePass, regionName,
} from './world.js';
import { GEAR } from './quest.js';
import { resolveChoice, encounterTitle } from './encounter.js';
import { drawFrame, VIEW_W, VIEW_H } from './render.js';
import { keyToAction, isChoiceKey } from './input.js';
import { applyShot } from './shots.js';

/** A fresh run on a seed. */
export function newGame(seedText) {
  const world = generateWorld(seedText);
  return {
    seed: seedText,
    world,
    player: { x: world.trailhead.x, y: world.trailhead.y },
    hp: 20,
    maxHp: 20,
    turns: 0,
    kills: 0,
    gear: new Set(),
    phase: 'title',
    encounter: null,
    questDone: false,
    clueKnown: false,
    regionsVisited: new Set([1]),
    outcome: null,
    outcomeLine: '',
    causeOfDeath: null,
    log: ['You stand at the trailhead. The mountain calls.'],
  };
}

function say(game, line) {
  game.log.push(line);
  if (game.log.length > 40) game.log.shift();
}

function checkDeath(game, cause) {
  if (game.hp > 0) return false;
  game.hp = 0;
  game.phase = 'end';
  game.outcome = 'died';
  game.causeOfDeath = cause;
  game.outcomeLine = `You died in region ${regionAt(game.world, game.player.x, game.player.y)} — ${cause}. The mountain keeps its silence.`;
  return true;
}

function settleQuest(game) {
  if (game.questDone) return;
  game.questDone = true;
  game.world.tiles[game.world.target.y][game.world.target.x] = '.';
  say(game, game.world.quest.doneLine);
  for (const note of changePass(game.world, game.world.rng)) say(game, note);
}

function winRun(game) {
  game.phase = 'end';
  game.outcome = 'won';
  game.outcomeLine = `${game.world.quest.doneLine} You are home.`;
}

function afterTurn(game) {
  game.turns++;
  wanderMonsters(game.world, game.player, game.world.rng);
  game.regionsVisited.add(regionAt(game.world, game.player.x, game.player.y));
}

function tryMove(game, dx, dy) {
  const nx = game.player.x + dx;
  const ny = game.player.y + dy;
  const monster = monsterAt(game.world, nx, ny);
  if (monster) {
    game.encounter = { monster, fromX: game.player.x, fromY: game.player.y, dx, dy };
    game.phase = 'encounter';
    say(game, encounterTitle(monster));
    return;
  }
  const gate = canEnter(game.world, nx, ny, game.gear);
  if (!gate.ok) {
    say(game, gate.why);
    return;
  }
  game.player.x = nx;
  game.player.y = ny;
  const region = regionAt(game.world, nx, ny);
  if (!game.regionsVisited.has(region)) say(game, `Region ${region}/9 — ${regionName(region)}.`);
  const target = game.world.target;
  if (!game.questDone && nx === target.x && ny === target.y) {
    if (game.world.quest.kind === 'beast') {
      const beast = {
        x: nx, y: ny, glyph: 'B', name: 'pale beast',
        hp: 14, maxHp: 14, dmg: 5, region: 9, den: true,
      };
      game.encounter = { monster: beast, fromX: game.player.x - dx, fromY: game.player.y - dy, dx, dy };
      game.phase = 'encounter';
      say(game, 'The pale beast rises from its den! Drive it out or die.');
      return;
    }
    settleQuest(game);
  } else if (game.questDone && nx === game.world.trailhead.x && ny === game.world.trailhead.y) {
    afterTurn(game);
    winRun(game);
    return;
  }
  afterTurn(game);
}

function pickUp(game) {
  const item = itemAt(game.world, game.player.x, game.player.y);
  if (!item) {
    say(game, 'Nothing to pick up here.');
    return;
  }
  game.gear.add(item.gear);
  game.world.items = game.world.items.filter((it) => it !== item);
  game.world.tiles[game.player.y][game.player.x] = '.';
  say(game, `Picked up ${GEAR[item.gear].name} (${GEAR[item.gear].glyph}). ${GEAR[item.gear].use}`);
  afterTurn(game);
}

function readStone(game) {
  const clue = game.world.clue;
  if (game.player.x === clue.x && game.player.y === clue.y) {
    game.clueKnown = true;
    say(game, game.world.quest.clue);
    afterTurn(game);
    return;
  }
  say(game, 'Nothing to read here. The carved stone (i) waits in region 3.');
}

function eatRations(game) {
  if (!game.gear.has('rations')) {
    say(game, 'You carry no rations.');
    return;
  }
  game.gear.delete('rations');
  game.hp = Math.min(game.maxHp, game.hp + 6);
  say(game, `You eat. Warmth returns — HP ${game.hp}/${game.maxHp}.`);
  afterTurn(game);
}

function clearRubble(game) {
  if (!game.gear.has('pick')) {
    say(game, 'Rockfall needs a climbing pick (P) to clear.');
    return;
  }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    const x = game.player.x + dx;
    const y = game.player.y + dy;
    if (game.world.tiles[y] && game.world.tiles[y][x] === 'X') {
      game.world.tiles[y][x] = '.';
      say(game, 'You pick the rubble clear. The old trail opens again.');
      afterTurn(game);
      return;
    }
  }
  say(game, 'No rubble beside you.');
}

function resolveEncounter(game, choiceKey) {
  const enc = game.encounter;
  if (!enc) return;
  const monster = enc.monster;
  const result = resolveChoice(game, monster, choiceKey);
  for (const line of result.lines) say(game, line);
  if (result.outcome === 'denied') return;
  if (result.outcome === 'slain') {
    game.world.monsters = game.world.monsters.filter((m) => m !== monster);
    game.kills++;
    if (monster.den) settleQuest(game);
    game.encounter = null;
    game.phase = 'play';
    afterTurn(game);
  } else if (result.outcome === 'lured') {
    game.world.monsters = game.world.monsters.filter((m) => m !== monster);
    game.encounter = null;
    game.phase = 'play';
    afterTurn(game);
  } else if (result.outcome === 'snuck') {
    // Slip through: the creature steps aside, you take its tile.
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]];
    for (const [dx, dy] of dirs) {
      const x = monster.x + dx;
      const y = monster.y + dy;
      if (canEnter(game.world, x, y, game.gear).ok && !monsterAt(game.world, x, y)
        && !(x === game.player.x && y === game.player.y)) {
        monster.x = x;
        monster.y = y;
        break;
      }
    }
    game.player.x = enc.fromX + enc.dx;
    game.player.y = enc.fromY + enc.dy;
    game.encounter = null;
    game.phase = 'play';
    afterTurn(game);
  } else if (result.outcome === 'fled') {
    game.encounter = null;
    game.phase = 'play';
    afterTurn(game);
  } else if (result.outcome === 'hurt') {
    afterTurn(game);
    checkDeath(game, `slain by a ${monster.name}`);
  }
  if (game.phase === 'play') {
    game.regionsVisited.add(regionAt(game.world, game.player.x, game.player.y));
  }
}

/** Feed one key press into the game, then redraw. */
export function handleKey(game, eventKey) {
  // Encounter choices come first: 'a'/'s' are movement keys in play but
  // attack/sneak in an encounter, and 't'/'f' name no other action.
  if (game.phase === 'encounter' && isChoiceKey(eventKey)) {
    resolveEncounter(game, eventKey.toLowerCase());
    return;
  }
  const action = keyToAction(eventKey);
  if (!action) return;
  if (game.phase === 'title') {
    if (action.kind === 'enter') game.phase = 'play';
    else if (action.kind === 'newSeed') return 'newSeed';
    return;
  }
  if (game.phase === 'end') {
    if (action.kind === 'enter') return 'restart';
    if (action.kind === 'newSeed') return 'newSeed';
    return;
  }
  if (game.phase === 'encounter') return;
  // phase === 'play'
  if (action.kind === 'move') tryMove(game, action.dx, action.dy);
  else if (action.kind === 'wait') afterTurn(game);
  else if (action.kind === 'get') pickUp(game);
  else if (action.kind === 'read') readStone(game);
  else if (action.kind === 'eat') eatRations(game);
  else if (action.kind === 'clear') clearRubble(game);
  else if (action.kind === 'newSeed') return 'newSeed';
}

/** Boot the game on the page's canvas. */
export function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed') || '7';
  const shot = params.get('shot');
  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  let game = newGame(seed);
  if (shot) applyShot(game, shot);
  const redraw = () => drawFrame(ctx, game);
  redraw();
  window.addEventListener('keydown', (event) => {
    const arrows = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
    if (arrows.includes(event.key)) event.preventDefault();
    const result = handleKey(game, event.key);
    if (result === 'newSeed') {
      game = newGame(String(Math.floor(Math.random() * 100000)));
      say(game, `A new seed: ${game.seed}. The mountain reshuffles itself.`);
    } else if (result === 'restart') {
      game = newGame(game.seed);
      game.phase = 'play';
    }
    redraw();
  });
}

boot();
