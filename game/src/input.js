// Keyboard: one key, one turn. This file only translates keys into actions;
// main.js decides what each action does in the current phase.

const MOVES = {
  arrowup: [0, -1], w: [0, -1], k: [0, -1],
  arrowdown: [0, 1], s: [0, 1], j: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0],
  arrowright: [1, 0], d: [1, 0], l: [1, 0],
};

/**
 * Translate a keyboard event key into an action, or null when the key does
 * nothing. Actions: { kind: 'move', dx, dy } | { kind: 'wait' } |
 * { kind: 'get' } | { kind: 'read' } | { kind: 'eat' } | { kind: 'clear' } |
 * { kind: 'enter' } | { kind: 'newSeed' } | { kind: 'choice', key }.
 */
export function keyToAction(eventKey) {
  const k = eventKey.toLowerCase();
  if (k === 'enter') return { kind: 'enter' };
  if (k === 'n') return { kind: 'newSeed' };
  if (k === 'g') return { kind: 'get' };
  if (k === 'r') return { kind: 'read' };
  if (k === 'e') return { kind: 'eat' };
  if (k === 'x') return { kind: 'clear' };
  if (k === '.' || k === ' ') return { kind: 'wait' };
  if (MOVES[k]) {
    const [dx, dy] = MOVES[k];
    return { kind: 'move', dx, dy };
  }
  return null;
}

/** Encounter choice keys: a / t / s / f. */
export function isChoiceKey(eventKey) {
  return ['a', 't', 's', 'f'].includes(eventKey.toLowerCase());
}
