// Lantern Lake tuning: the lake's spots, its fish, the gear shop and the day.
// Everything the rules and the renderer agree on lives here, so a balance change
// is one edit and the dossier outline reads like a contents page.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const WATER_Y = 402; // where sky ends and the lake begins
export const DOCK_X = 238; // the angler stands here; casts land to the right
export const DAY_START_MIN = 15 * 60; // 15:00, long afternoon light
export const DAY_END_MIN = 23 * 60; // 23:00, lanterns out
export const CAST_MINUTES = 38; // each cast moves the clock this far
export const DAY_GOAL_COINS = 320; // a day worth this much is a day well fished

// Four spots along the shore. Depth and cover decide which fish are under the
// bobber; snag is the chance a far cast into cover tangles before it settles.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'shallow', snag: 0.04,
    note: 'Small fish, fast bites, the odd perch in the stems.' },
  { id: 'lilies', name: 'Lily Cove', key: '2', depth: 'mid', snag: 0.1,
    note: 'Koi drift under the pads when the light goes gold.' },
  { id: 'channel', name: 'Deep Channel', key: '3', depth: 'deep', snag: 0.0,
    note: 'Slow bites, heavy fish. Cast far and be patient.' },
  { id: 'dock', name: 'Lantern Dock', key: '4', depth: 'mid', snag: 0.02,
    note: 'Lantern light draws night fish after dusk.' },
];

// The cast lands in one of three bands; band plus spot plus hour picks the fish.
export const BANDS = [
  { id: 'near', name: 'near bank', maxPower: 0.38 },
  { id: 'mid', name: 'open water', maxPower: 0.72 },
  { id: 'far', name: 'far water', maxPower: 1.01 },
];

// Light phases by clock hour. Fish carry the phases they feed in.
export const PHASES = [
  { id: 'afternoon', name: 'Afternoon', until: 17.5 },
  { id: 'golden', name: 'Golden hour', until: 19.25 },
  { id: 'dusk', name: 'Dusk', until: 20.75 },
  { id: 'night', name: 'Lantern night', until: 24 },
];

export function phaseAt(minutes) {
  const hour = minutes / 60;
  return PHASES.find((p) => hour < p.until) ?? PHASES[PHASES.length - 1];
}

// Eight original species. weight is the base chance before spot/band/hour
// multipliers; strength drives the fight; price is coins per kilogram.
export const SPECIES = [
  { id: 'minnow', name: 'Pale Minnow', kg: [0.08, 0.3], price: 26, strength: 0.25, weight: 30,
    spots: ['reeds', 'dock'], bands: ['near', 'mid'], phases: ['afternoon', 'golden', 'dusk'],
    body: '#cfd8c9', belly: '#f2f0df', fin: '#9db894', pattern: 'plain', shape: 'slim' },
  { id: 'perch', name: 'Reed Perch', kg: [0.3, 0.9], price: 44, strength: 0.45, weight: 24,
    spots: ['reeds', 'lilies'], bands: ['near', 'mid'], phases: ['afternoon', 'golden', 'dusk', 'night'],
    body: '#7fa653', belly: '#e8e3b8', fin: '#d97b3f', pattern: 'stripes', shape: 'deep' },
  { id: 'bream', name: 'Copper Bream', kg: [0.5, 1.6], price: 52, strength: 0.55, weight: 18,
    spots: ['lilies', 'channel', 'dock'], bands: ['mid', 'far'], phases: ['afternoon', 'golden', 'dusk'],
    body: '#b07a45', belly: '#e6c491', fin: '#7c4f2a', pattern: 'scales', shape: 'deep' },
  { id: 'trout', name: 'Lantern Trout', kg: [0.6, 2.1], price: 78, strength: 0.75, weight: 13,
    spots: ['channel', 'dock'], bands: ['mid', 'far'], phases: ['golden', 'dusk', 'night'],
    body: '#5d7f8c', belly: '#e9e2c8', fin: '#c96f4a', pattern: 'spots', shape: 'slim' },
  { id: 'catfish', name: 'Mudwhisker', kg: [1.2, 4.2], price: 64, strength: 0.95, weight: 9,
    spots: ['channel', 'reeds'], bands: ['far', 'mid'], phases: ['dusk', 'night'],
    body: '#5a5b52', belly: '#b9b39b', fin: '#3f4038', pattern: 'plain', shape: 'long', whiskers: true },
  { id: 'koi', name: 'Ember Koi', kg: [0.8, 2.6], price: 120, strength: 0.7, weight: 7,
    spots: ['lilies', 'dock'], bands: ['near', 'mid'], phases: ['golden', 'dusk'],
    body: '#e8e3d5', belly: '#f7f2e2', fin: '#d95f33', pattern: 'patches', shape: 'deep' },
  { id: 'pike', name: 'Channel Pike', kg: [1.5, 5.0], price: 92, strength: 1.15, weight: 6,
    spots: ['channel', 'lilies'], bands: ['far'], phases: ['afternoon', 'dusk', 'night'],
    body: '#4d6b4f', belly: '#d8dcb4', fin: '#33482f', pattern: 'spots', shape: 'long', teeth: true },
  { id: 'moonkoi', name: 'Moon Koi', kg: [1.0, 3.0], price: 210, strength: 0.9, weight: 2.2,
    spots: ['dock', 'lilies'], bands: ['mid', 'far'], phases: ['night'],
    body: '#e9ecf4', belly: '#ffffff', fin: '#8fa3cc', pattern: 'glow', shape: 'deep' },
];

// Gear tiers. Each track is bought in order; index 0 is what you start with.
export const GEAR = [
  { id: 'rod', name: 'Rod', note: 'Reels faster, bends instead of breaking.',
    tiers: [
      { name: 'Willow switch', cost: 0, reel: 1.0, flex: 0.0 },
      { name: 'Split-cane rod', cost: 60, reel: 1.25, flex: 0.12 },
      { name: 'Lanternwood rod', cost: 160, reel: 1.55, flex: 0.24 },
    ] },
  { id: 'line', name: 'Line', note: 'How much tension the line forgives.',
    tiers: [
      { name: 'Twine line', cost: 0, limit: 1.0 },
      { name: 'Braided line', cost: 55, limit: 1.3 },
      { name: 'Silk-steel line', cost: 150, limit: 1.65 },
    ] },
  { id: 'lure', name: 'Lure', note: 'Bites come sooner; rare fish notice you.',
    tiers: [
      { name: 'Bread crust', cost: 0, bite: 1.0, rare: 1.0 },
      { name: 'Copper spinner', cost: 70, bite: 0.78, rare: 1.5 },
      { name: 'Firefly lure', cost: 180, bite: 0.6, rare: 2.3 },
    ] },
  { id: 'lantern', name: 'Lantern', note: 'A wider bite window; night fish gather.',
    tiers: [
      { name: 'Dock lantern', cost: 0, window: 0.85, night: 1.0 },
      { name: 'Paper lantern', cost: 50, window: 1.1, night: 1.6 },
      { name: 'Moon lantern', cost: 140, window: 1.4, night: 2.4 },
    ] },
];

export const BEST_KEY = 'lantern-lake-best-day';
