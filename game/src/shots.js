// Scripted states for the screenshots: the same game, the same code, with
// the run placed where the shot needs it (start, an ordinary encounter,
// the changed pass on the way back, the run's end). Each shot is a real
// render of the game's own code, driven by ?shot= in the URL.

import { monsterAt, changePass, regionName } from './world.js';
import { encounterTitle } from './encounter.js';

/** Put `game` into the state a named shot shows. Unknown shots change nothing. */
export function applyShot(game, shot) {
  const world = game.world;
  if (shot === 'start') {
    game.phase = 'play';
    game.log = [
      `Seed ${game.seed} — ${world.quest.name}.`,
      'Read the carved stone (i) in region 3.',
      'You stand at the trailhead. The mountain calls.',
    ];
    return;
  }

  if (shot === 'encounter') {
    game.phase = 'play';
    // Find an ordinary creature in the early pass and step up to it.
    const monster = world.monsters.find((m) => m.region === 2 || m.region === 3);
    if (!monster) return;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const x = monster.x + dx;
      const y = monster.y + dy;
      const tile = world.tiles[y] && world.tiles[y][x];
      if ((tile === '.' || tile === ',' || tile === '"' || tile === '~' || tile === '*')
        && !monsterAt(world, x, y)) {
        game.player.x = x;
        game.player.y = y;
        game.regionsVisited.add(2);
        game.regionsVisited.add(3);
        game.gear.add('torch');
        game.gear.add('cloak');
        game.log = [
          'Region 3/9 — Carved Stones.',
          encounterTitle(monster),
          'A real choice. What do you do?',
        ];
        game.encounter = { monster, fromX: x, fromY: y, dx: -dx, dy: -dy };
        game.phase = 'encounter';
        return;
      }
    }
    return;
  }

  if (shot === 'return') {
    game.phase = 'play';
    game.questDone = true;
    game.clueKnown = true;
    game.gear.add('lantern');
    game.gear.add('crampons');
    game.gear.add('rope');
    game.gear.add('torch');
    game.gear.add('cloak');
    game.turns = 142;
    game.kills = 3;
    for (let r = 1; r <= 9; r++) game.regionsVisited.add(r);
    const notes = changePass(world, world.rng);
    void notes; // the change itself is the point; the log below says it shorter
    world.tiles[world.target.y][world.target.x] = '.';
    // Stand mid-pass on the way home, beside the fresh rubble.
    const rubble = world.rubble[0];
    if (rubble) {
      game.player.x = rubble.x + 1;
      game.player.y = rubble.y;
    } else {
      game.player.x = world.centers[6].x;
      game.player.y = world.centers[6].y;
    }
    game.log = [
      world.quest.doneLine,
      'ROCKFALL! Old trail blocked.',
      'New shortcut: regions 3–7.',
      'Storm closes in. Walk home.',
    ];
    return;
  }

  if (shot === 'end') {
    game.phase = 'end';
    game.questDone = true;
    game.clueKnown = true;
    game.outcome = 'won';
    game.outcomeLine = `${world.quest.doneLine} You are home.`;
    game.turns = 187;
    game.kills = 4;
    game.gear.add('lantern');
    game.gear.add('crampons');
    game.gear.add('rope');
    game.gear.add('cloak');
    for (let r = 1; r <= 9; r++) game.regionsVisited.add(r);
    game.player.x = world.trailhead.x;
    game.player.y = world.trailhead.y;
    game.log = [
      world.quest.doneLine,
      'The pass changed behind you — and you walked it anyway.',
      'You are home.',
    ];
    return;
  }
}
