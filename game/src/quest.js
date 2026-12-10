// Quests, clues and gear: the three things that make a seed a run.
// One seed sets exactly one quest. A true clue names the quest's target
// region and the gear that opens the way, so the run is solvable by reading.

/** The three quest kinds, each with its target, its verb and its end line. */
export const QUESTS = {
  relic: {
    id: 'relic',
    name: 'Recover the Sun Relic',
    target: 'the summit shrine',
    targetGlyph: '♦',
    verb: 'Take the relic from the shrine',
    doneLine: 'The Sun Relic is yours. The mountain lets you go — walk home.',
  },
  curse: {
    id: 'curse',
    name: 'Break the Grey Curse',
    target: 'the broken altar',
    targetGlyph: '†',
    verb: 'Break the curse at the altar',
    doneLine: 'The curse breaks like thin ice. The mountain lets you go — walk home.',
  },
  beast: {
    id: 'beast',
    name: 'Drive Out the Pale Beast',
    target: 'the beast’s den',
    targetGlyph: 'B',
    verb: 'Drive the beast from its den',
    doneLine: 'The beast is gone over the ridge. The mountain lets you go — walk home.',
  },
};

/** Every gear piece: what it is, what it opens, and its one-line use. */
export const GEAR = {
  crampons: {
    id: 'crampons', glyph: 'C', name: 'Crampons',
    use: 'Grip the ice field (region 5) without sliding.',
  },
  lantern: {
    id: 'lantern', glyph: 'L', name: 'Lantern',
    use: 'Light the dark tunnel (region 6) — and see one tile further.',
  },
  rope: {
    id: 'rope', glyph: 'R', name: 'Rope',
    use: 'Climb the cliff face (region 8) to the summit road.',
  },
  torch: {
    id: 'torch', glyph: 'T', name: 'Torch',
    use: 'Throw it to lure a creature away, or light a cold camp.',
  },
  cloak: {
    id: 'cloak', glyph: 'W', name: 'Warm Cloak',
    use: 'Sneak past creatures unheard, and shrug off the storm.',
  },
  rations: {
    id: 'rations', glyph: 'F', name: 'Rations',
    use: 'Eat to recover 6 HP. Press E to eat.',
  },
  pick: {
    id: 'pick', glyph: 'P', name: 'Climbing Pick',
    use: 'Clear one rockfall tile. Press X beside rubble.',
  },
};

/** Which gear gates which region entrance (region number -> gear id). */
export const GATES = { 5: 'crampons', 6: 'lantern', 8: 'rope' };

/** Region names, 1 to 9, from the trailhead to the summit. */
export const REGION_NAMES = [
  'Trailhead Pines', 'Goatherd Huts', 'Carved Stones', 'The Scree Slope',
  'The Ice Field', 'The Dark Tunnel', 'The Old Camp', 'The Cliff Face',
  'The Summit Shrine',
];

/** Build a quest for a seed: kind, target region (always 9), and its clue. */
export function makeQuest(rng) {
  const kinds = ['relic', 'curse', 'beast'];
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const quest = QUESTS[kind];
  const need = kind === 'relic' ? 'lantern' : kind === 'curse' ? 'crampons' : 'torch';
  const needName = GEAR[need].name;
  return {
    kind,
    name: quest.name,
    target: quest.target,
    targetGlyph: quest.targetGlyph,
    verb: quest.verb,
    doneLine: quest.doneLine,
    targetRegion: 9,
    needGear: need,
    clueRegion: 3,
    clue: `TRUE CLUE — ${quest.name}: the ${quest.target} waits in region 9. ` +
      `Bring a ${needName} (${GEAR[need].glyph}). False trail points to region 4 — trust the stone.`,
    rumour: 'RUMOUR — old Joren swears the prize lies in region 4. He is wrong.',
  };
}

/** One-line summary of the quest for the HUD. */
export function questSummary(quest) {
  return `${quest.name} — ${quest.verb} (region 9)`;
}
