// Verdant Gambit — card, keeper and relic definitions (36 cards, 6 keepers, 18 relics).

export const SUITS = [
  { id: 'leaf', name: 'Leaf', color: '#3e7d44', soft: '#dcebd2', shape: 'leaf' },
  { id: 'sun', name: 'Sun', color: '#c47b12', soft: '#f7e3ba', shape: 'sun' },
  { id: 'drop', name: 'Drop', color: '#2b6f9e', soft: '#d3e6f2', shape: 'drop' },
  { id: 'stone', name: 'Stone', color: '#b0512f', soft: '#f3d9cc', shape: 'stone' },
];

const NAMES = {
  leaf: ['Sprout', 'Fern Frond', 'Vine Lash', 'Moss Ward', 'Willow Veil', 'Bloom Guard', 'Briar Snare', 'Canopy Wall', 'Elderleaf'],
  sun: ['First Ray', 'Sunbeam', 'Solar Flare', 'Warmth', 'Sun Lance', 'Golden Hour', 'Solar Crown', 'Nova Bloom', 'Heart of Sun'],
  drop: ['Dewdrop', 'Mist Step', 'Rain Dart', 'Spring Flow', 'Tide Surge', 'Monsoon', 'Deep Current', 'Storm Glass', 'Ocean Heart'],
  stone: ['Pebble', 'Clay Fist', 'Gravel Guard', 'Stonewall', 'Terracotta', 'Boulder', 'Obsidian Edge', 'Mountain Root', 'Worldstone'],
};

// One effect recipe per suit; rank scales the numbers, cost steps every 3 ranks.
function recipe(suit, rank) {
  if (suit === 'leaf') return { block: 3 + rank, heal: Math.ceil(rank / 2) };
  if (suit === 'sun') return { dmg: 4 + rank * 2 };
  if (suit === 'drop') return { dmg: 2 + rank, draw: rank >= 5 ? 1 : 0, energy: rank >= 8 ? 1 : 0 };
  return { dmg: 2 + Math.ceil(rank * 1.2), block: 2 + Math.ceil(rank / 2) };
}

export function costOf(rank) {
  if (rank === 1) return 0;
  if (rank <= 4) return 1;
  if (rank <= 7) return 2;
  return 3;
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({
        id: `${suit.id}-${rank}`,
        suit: suit.id,
        rank,
        name: NAMES[suit.id][rank - 1],
        cost: costOf(rank),
        ...recipe(suit.id, rank),
      });
    }
  }
  return deck; // 36 unique cards
}

export function effectText(card) {
  const parts = [];
  if (card.dmg) parts.push(`Deal ${card.dmg}`);
  if (card.block) parts.push(`Shield ${card.block}`);
  if (card.heal) parts.push(`Heal ${card.heal}`);
  if (card.draw) parts.push(`Draw ${card.draw}`);
  if (card.energy) parts.push(`+${card.energy} Energy`);
  return parts.join(' · ');
}

export const KEEPERS = [
  { name: 'Pippa the Sprout-Keeper', title: 'Keeper I · Seedling Row', hp: 40, atk: 8, hue: '#7ba05b', glyph: 'P' },
  { name: 'Bram the Rain-Tender', title: 'Keeper II · Mist Gallery', hp: 52, atk: 11, hue: '#4a86a8', glyph: 'B' },
  { name: 'Sola the Sun-Warden', title: 'Keeper III · Solar Dome', hp: 64, atk: 13, hue: '#c98a1b', glyph: 'S' },
  { name: 'Tilda the Stone-Mason', title: 'Keeper IV · Terracotta Court', hp: 78, atk: 16, hue: '#b0512f', glyph: 'T' },
  { name: 'Orin the Night-Gardener', title: 'Keeper V · Moon Conservatory', hp: 94, atk: 19, hue: '#5b5f97', glyph: 'O' },
  { name: 'Verdania, First Gardener', title: 'Keeper VI · The Heart Tree', hp: 112, atk: 22, hue: '#2f6b3a', glyph: 'V' },
];

export const RELICS = [
  { id: 'dew-charm', name: 'Dew Charm', icon: '◍', text: 'Heal 3 at the start of each duel.' },
  { id: 'sun-lens', name: 'Sun Lens', icon: '◎', text: 'Sun cards deal +2 damage.' },
  { id: 'root-boots', name: 'Root Boots', icon: '♣', text: '+6 Shield at the start of each duel.' },
  { id: 'rain-barrel', name: 'Rain Barrel', icon: '☂', text: 'Draw 1 extra card each turn.' },
  { id: 'clay-pot', name: 'Clay Pot', icon: '⬢', text: '+10 Max HP, heal 10 now.' },
  { id: 'pruning-shears', name: 'Pruning Shears', icon: '✂', text: 'First card each turn deals +3.' },
  { id: 'glasshouse-key', name: 'Glasshouse Key', icon: '⚷', text: '+1 Energy on turn 1 of each duel.' },
  { id: 'moss-cloak', name: 'Moss Cloak', icon: '❧', text: 'Leaf cards give +3 Shield.' },
  { id: 'stone-heart', name: 'Stone Heart', icon: '◆', text: 'Take 1 less damage from every hit.' },
  { id: 'seed-pouch', name: 'Seed Pouch', icon: '✿', text: 'Combo chain starts at ×2.' },
  { id: 'storm-vane', name: 'Storm Vane', icon: '➤', text: 'Drop cards deal +2 damage.' },
  { id: 'amber-bee', name: 'Amber Bee', icon: '✦', text: 'Heal 2 whenever you play a Sun card.' },
  { id: 'iron-trowel', name: 'Iron Trowel', icon: '†', text: 'Stone cards deal +2 damage.' },
  { id: 'fern-fan', name: 'Fern Fan', icon: '≋', text: 'Shield carries over between turns (half).' },
  { id: 'moon-dial', name: 'Moon Dial', icon: '☾', text: 'Enemy intents deal 2 less damage.' },
  { id: 'golden-watering-can', name: 'Golden Watering Can', icon: '♒', text: 'Heal 6 after each keeper victory.' },
  { id: 'thorn-gloves', name: 'Thorn Gloves', icon: '✚', text: 'Attackers take 3 damage back.' },
  { id: 'heart-seed', name: 'Heart Seed', icon: '♥', text: 'Once per run: survive a fatal hit at 10 HP.' },
];
