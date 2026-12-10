// Ordinary encounters: the tactical heart of the game. A creature blocks
// the path, and the choice — not the stats — decides how it ends.
//   A attack   — straight fight, both sides trade blows.
//   T torch    — throw a torch: the creature chases the flame away.
//   S sneak    — slip past unseen (needs the Warm Cloak, or a quiet step).
//   F flee     — step back the way you came, unharmed but the creature stays.

import { rollChance, rollInt } from './rng.js';

/** The four choices, with their keys and one-line promises. */
export const CHOICES = [
  { key: 'a', label: 'ATTACK', hint: 'Trade blows. You hit first.' },
  { key: 't', label: 'THROW TORCH', hint: 'Needs a torch. Lures it away.' },
  { key: 's', label: 'SNEAK PAST', hint: 'Needs the Warm Cloak — or luck.' },
  { key: 'f', label: 'FLEE', hint: 'Step back. It stays where it is.' },
];

/**
 * Resolve one encounter choice. Returns { lines, outcome } where outcome is
 * 'slain' | 'lured' | 'snuck' | 'fled' | 'fight' | 'hurt' | 'denied'.
 * 'fight' means the creature still stands and the encounter stays open;
 * 'hurt' means the creature hit back and the encounter stays open.
 */
export function resolveChoice(game, monster, choiceKey) {
  const rng = game.world.rng;
  const lines = [];
  const has = (gear) => game.gear.has(gear);

  if (choiceKey === 'a') {
    const dmg = rollInt(rng, 3, 5) + (has('pick') ? 1 : 0);
    monster.hp -= dmg;
    lines.push(`You strike the ${monster.name} for ${dmg}.`);
    if (monster.hp <= 0) {
      lines.push(`The ${monster.name} falls. The path is yours.`);
      return { lines, outcome: 'slain' };
    }
    const back = rollInt(rng, 1, monster.dmg);
    game.hp -= back;
    lines.push(`It snaps back for ${back}. You have ${Math.max(game.hp, 0)} HP.`);
    return { lines, outcome: monster.hp > 0 ? 'hurt' : 'slain' };
  }

  if (choiceKey === 't') {
    if (!has('torch')) {
      lines.push('You have no torch to throw.');
      return { lines, outcome: 'denied' };
    }
    game.gear.delete('torch');
    lines.push('You hurl the burning torch down the trail.');
    lines.push(`The ${monster.name} chases the flame into the dark. Gone.`);
    return { lines, outcome: 'lured' };
  }

  if (choiceKey === 's') {
    if (has('cloak')) {
      lines.push('Cloak pulled close, you drift past like snowfall. Unseen.');
      return { lines, outcome: 'snuck' };
    }
    if (rollChance(rng, 0.35)) {
      lines.push('You hold your breath — and slip past by a whisker.');
      return { lines, outcome: 'snuck' };
    }
    const back = rollInt(rng, 1, monster.dmg);
    game.hp -= back;
    lines.push(`It hears you! It lunges for ${back} before you can move.`);
    return { lines, outcome: 'hurt' };
  }

  if (choiceKey === 'f') {
    lines.push(`You step back from the ${monster.name}. It watches you go.`);
    return { lines, outcome: 'fled' };
  }

  return { lines: ['No such choice.'], outcome: 'denied' };
}

/** A one-line description of the creature for the encounter panel. */
export function encounterTitle(monster) {
  return `A ${monster.name} blocks the path!  HP ${monster.hp}/${monster.maxHp} — it hits for up to ${monster.dmg}.`;
}
