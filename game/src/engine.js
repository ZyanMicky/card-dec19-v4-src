// Verdant Gambit — duel engine. Pure logic, no DOM: the same code drives the
// browser UI and the headless greedy-bot balance simulation.
import { buildDeck, KEEPERS, RELICS } from './cards.js';

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createRun(mode = 'ladder', seed = 20261219) {
  return {
    mode, seed, rng: makeRng(seed),
    screen: 'title', // title | duel | draft | victory | defeat
    keeperIndex: 0, wins: 0, score: 0,
    player: { hp: 60, maxHp: 60, shield: 0, energy: 3, maxEnergy: 3 },
    relics: [], heartSeedUsed: false,
    duel: null, draft: [], log: [], paused: false, help: false,
  };
}

function has(run, id) { return run.relics.some((r) => r.id === id); }

export function keeperFor(run) {
  const base = KEEPERS[Math.min(run.keeperIndex, KEEPERS.length - 1)];
  if (run.mode === 'endless' && run.keeperIndex >= KEEPERS.length) {
    const tier = run.keeperIndex - KEEPERS.length + 1;
    return { ...base, name: `${base.name} · Echo ${tier}`, hp: base.hp + tier * 14, atk: base.atk + tier * 2 };
  }
  return base;
}

function rollIntent(run) {
  const keeper = run.duel.keeper;
  const roll = run.rng();
  const charge = run.duel.charged ? Math.ceil(keeper.atk * 0.7) : 0;
  if (roll < 0.62) return { kind: 'attack', amount: keeper.atk + charge, label: `Attack ${keeper.atk + charge}` };
  if (roll < 0.8) return { kind: 'charge', amount: 0, label: 'Charging…' };
  if (roll < 0.92) return { kind: 'block', amount: 8 + run.keeperIndex * 2, label: `Shield ${8 + run.keeperIndex * 2}` };
  return { kind: 'heal', amount: 7, label: 'Heal 7' };
}

export function startDuel(run) {
  const keeper = keeperFor(run);
  const p = run.player;
  p.shield = has(run, 'root-boots') ? 6 : 0;
  p.energy = p.maxEnergy + (has(run, 'glasshouse-key') ? 1 : 0);
  if (has(run, 'dew-charm')) p.hp = Math.min(p.maxHp, p.hp + 3);
  run.duel = {
    keeper: { ...keeper, hp: keeper.hp, maxHp: keeper.hp, shield: 0 },
    deck: shuffled(buildDeck(), run.rng), hand: [], discard: [],
    turn: 1, chain: has(run, 'seed-pouch') ? 2 : 1, lastSuit: null,
    playedThisTurn: 0, charged: false, intent: null, over: false,
  };
  run.duel.intent = rollIntent(run);
  drawCards(run, 5);
  run.screen = 'duel';
  run.log = [`${keeper.name} steps into the glasshouse light.`];
  return run;
}

export function drawCards(run, count) {
  const duel = run.duel;
  for (let i = 0; i < count; i++) {
    if (duel.deck.length === 0) {
      duel.deck = shuffled(duel.discard, run.rng);
      duel.discard = [];
    }
    if (duel.deck.length) duel.hand.push(duel.deck.pop());
  }
}

function dealToKeeper(run, amount) {
  const keeper = run.duel.keeper;
  const blocked = Math.min(keeper.shield, amount);
  keeper.shield -= blocked;
  keeper.hp -= amount - blocked;
  return amount - blocked;
}

export function playCard(run, handIndex) {
  const duel = run.duel;
  const card = duel.hand[handIndex];
  if (!card || duel.over || run.player.energy < card.cost) return null;
  run.player.energy -= card.cost;
  duel.hand.splice(handIndex, 1);
  duel.discard.push(card);

  // Resonance: same suit as the previous card this turn grows the chain ×2→×3→×4.
  if (duel.lastSuit === card.suit) duel.chain = Math.min(4, duel.chain + 1);
  else if (duel.playedThisTurn > 0) duel.chain = 1;
  duel.lastSuit = card.suit;
  const mult = duel.chain;
  const events = [];

  if (card.dmg) {
    let dmg = card.dmg * mult;
    if (card.suit === 'sun' && has(run, 'sun-lens')) dmg += 2;
    if (card.suit === 'drop' && has(run, 'storm-vane')) dmg += 2;
    if (card.suit === 'stone' && has(run, 'iron-trowel')) dmg += 2;
    if (duel.playedThisTurn === 0 && has(run, 'pruning-shears')) dmg += 3;
    const dealt = dealToKeeper(run, dmg);
    run.score += dealt * 10;
    events.push(`${card.name} ×${mult} hits for ${dmg}.`);
  }
  if (card.block) {
    const shield = card.block * mult + (card.suit === 'leaf' && has(run, 'moss-cloak') ? 3 : 0);
    run.player.shield += shield;
    events.push(`${card.name} ×${mult} raises ${shield} Shield.`);
  }
  if (card.heal) {
    const healed = Math.min(run.player.maxHp - run.player.hp, card.heal * mult);
    run.player.hp += healed;
    if (healed) events.push(`${card.name} heals ${healed}.`);
  }
  if (card.suit === 'sun' && has(run, 'amber-bee')) {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 2);
  }
  if (card.draw) { drawCards(run, card.draw); events.push(`Drew ${card.draw}.`); }
  if (card.energy) run.player.energy += card.energy;
  duel.playedThisTurn++;
  run.log = [...events, ...run.log].slice(0, 5);

  if (duel.keeper.hp <= 0) finishDuel(run, true);
  return events;
}

export function endTurn(run) {
  const duel = run.duel;
  if (!duel || duel.over) return;
  const intent = duel.intent;
  const p = run.player;
  if (intent.kind === 'attack') {
    let amount = intent.amount;
    if (has(run, 'moon-dial')) amount = Math.max(0, amount - 2);
    if (has(run, 'stone-heart')) amount = Math.max(0, amount - 1);
    const blocked = Math.min(p.shield, amount);
    p.shield -= blocked;
    p.hp -= amount - blocked;
    run.log = [`${duel.keeper.name} attacks for ${amount} (${blocked} blocked).`, ...run.log].slice(0, 5);
    if (has(run, 'thorn-gloves')) dealToKeeper(run, 3);
    duel.charged = false;
  } else if (intent.kind === 'charge') {
    duel.charged = true;
    run.log = [`${duel.keeper.name} is charging a heavier blow…`, ...run.log].slice(0, 5);
  } else if (intent.kind === 'block') {
    duel.keeper.shield += intent.amount;
    run.log = [`${duel.keeper.name} raises ${intent.amount} Shield.`, ...run.log].slice(0, 5);
  } else if (intent.kind === 'heal') {
    duel.keeper.hp = Math.min(duel.keeper.maxHp, duel.keeper.hp + intent.amount);
    run.log = [`${duel.keeper.name} heals ${intent.amount}.`, ...run.log].slice(0, 5);
  }

  if (duel.keeper.hp <= 0) return finishDuel(run, true);
  if (p.hp <= 0) {
    if (has(run, 'heart-seed') && !run.heartSeedUsed) {
      run.heartSeedUsed = true;
      p.hp = 10;
      run.log = ['The Heart Seed blooms — you survive at 10 HP!', ...run.log].slice(0, 5);
    } else {
      return finishDuel(run, false);
    }
  }

  duel.turn++;
  duel.chain = has(run, 'seed-pouch') ? 2 : 1;
  duel.lastSuit = null;
  duel.playedThisTurn = 0;
  if (!has(run, 'fern-fan')) p.shield = 0;
  else p.shield = Math.floor(p.shield / 2);
  p.energy = p.maxEnergy;
  duel.discard.push(...duel.hand);
  duel.hand = [];
  drawCards(run, 5 + (has(run, 'rain-barrel') ? 1 : 0));
  duel.intent = rollIntent(run);
}

function finishDuel(run, won) {
  run.duel.over = true;
  if (!won) {
    run.screen = 'defeat';
    run.log = ['The glasshouse dims. The keepers bow — rematch when ready.', ...run.log].slice(0, 5);
    return;
  }
  run.wins++;
  run.score += 500 + run.player.hp * 5;
  if (has(run, 'golden-watering-can')) {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 6);
  }
  const ladderDone = run.mode !== 'endless' && run.keeperIndex >= KEEPERS.length - 1;
  if (ladderDone) {
    run.screen = 'victory';
    run.log = ['Verdania yields the Heart Tree. The greenhouse blooms for you!', ...run.log].slice(0, 5);
    return;
  }
  const pool = RELICS.filter((r) => !has(run, r.id));
  run.draft = shuffled(pool, run.rng).slice(0, 3);
  run.screen = 'draft';
}

export function pickRelic(run, relicId) {
  const relic = run.draft.find((r) => r.id === relicId) ?? run.draft[0];
  if (relic) {
    run.relics.push(relic);
    if (relic.id === 'clay-pot') {
      run.player.maxHp += 10;
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + 10);
    }
  }
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12);
  run.keeperIndex++;
  startDuel(run);
}

// Greedy bot for balance checks: chain same-suit damage first, shield when the
// telegraphed intent would hurt, heal when low. Used by the local sim only.
export function greedyTurn(run) {
  let guard = 0;
  while (run.screen === 'duel' && !run.duel.over && guard++ < 12) {
    const hand = run.duel.hand;
    const intent = run.duel.intent;
    const incoming = intent.kind === 'attack' ? intent.amount : 0;
    let best = -1;
    let bestScore = -1;
    hand.forEach((card, i) => {
      if (card.cost > run.player.energy) return;
      const chainBonus = run.duel.lastSuit === card.suit ? 2.2 : 1;
      let score = (card.dmg ?? 0) * chainBonus;
      if (incoming > run.player.shield) score += (card.block ?? 0) * 1.4;
      if (run.player.hp < 25) score += (card.heal ?? 0) * 2;
      score += (card.draw ?? 0) * 4 + (card.energy ?? 0) * 5 - card.cost;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) break;
    playCard(run, best);
  }
  if (run.screen === 'duel' && !run.duel.over) endTurn(run);
}

export function simulateRun(seed, mode = 'ladder') {
  const run = createRun(mode, seed);
  startDuel(run);
  let guard = 0;
  while ((run.screen === 'duel' || run.screen === 'draft') && guard++ < 400) {
    if (run.screen === 'draft') pickRelic(run, run.draft[0]?.id);
    else greedyTurn(run);
  }
  return { won: run.screen === 'victory', wins: run.wins, hp: run.player.hp, score: run.score };
}
