// Verdant Gambit — rendering. Big readable cards, bright greenhouse palette,
// every screen shows HP / shield / energy / intent at a glance.
import { SUITS, KEEPERS, effectText } from './cards.js';

const suitOf = (id) => SUITS.find((s) => s.id === id);

export function suitIcon(suitId, size = 26) {
  const s = suitOf(suitId);
  const paths = {
    leaf: '<path d="M14 3 C7 8 5 16 8 25 C17 24 24 17 25 5 C20 3 16 2 14 3 Z M9 24 C12 17 17 11 23 7" fill="COLOR" stroke="COLOR" stroke-width="1.6"/>',
    sun: '<circle cx="15" cy="15" r="7" fill="COLOR"/><g stroke="COLOR" stroke-width="2.6" stroke-linecap="round"><path d="M15 2v4M15 24v4M2 15h4M24 15h4M6 6l3 3M21 21l3 3M24 6l-3 3M9 21l-3 3"/></g>',
    drop: '<path d="M15 3 C15 3 6 14 6 19 a9 8 0 0 0 18 0 C24 14 15 3 15 3Z" fill="COLOR"/>',
    stone: '<path d="M15 3 L26 15 L15 27 L4 15 Z" fill="COLOR"/><path d="M15 9 L20 15 L15 21 L10 15Z" fill="#fff8ea" opacity=".55"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-hidden="true">${paths[s.shape].replaceAll('COLOR', s.color)}</svg>`;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${maxHp} HP</span></div>`;
}

function ladderPips(run) {
  return `<div class="ladder" title="Keeper ladder">${KEEPERS.map((k, i) => {
    const state = i < run.wins ? 'done' : i === run.keeperIndex ? 'now' : '';
    return `<span class="pip ${state}" style="--hue:${k.hue}">${k.glyph}</span>`;
  }).join('<span class="pip-line"></span>')}</div>`;
}

function relicRow(run) {
  if (!run.relics.length) return '<div class="relics empty">No relics yet — win a duel to draft one</div>';
  return `<div class="relics">${run.relics.map((r) => `<span class="relic-chip" title="${r.name}: ${r.text}">${r.icon} ${r.name}</span>`).join('')}</div>`;
}

export function cardHtml(card, index, playable, chained) {
  const s = suitOf(card.suit);
  return `<button class="card ${playable ? '' : 'unplayable'} ${chained ? 'chained' : ''}" data-action="play" data-index="${index}"
    style="--suit:${s.color};--soft:${s.soft}" ${playable ? '' : 'disabled'} aria-label="${card.name}, cost ${card.cost}, ${effectText(card)}">
    <span class="card-top"><span class="cost">${card.cost}</span>${suitIcon(card.suit, 30)}<span class="rank">${card.rank}</span></span>
    <span class="card-name">${card.name}</span>
    <span class="card-suit">${s.name} · Rank ${card.rank}</span>
    <span class="card-effect">${effectText(card)}</span>
    <span class="card-key">${index + 1}</span>
  </button>`;
}

function intentBanner(run) {
  const intent = run.duel.intent;
  const icons = { attack: '⚔', charge: '◉', block: '⛨', heal: '✚' };
  const danger = intent.kind === 'attack' && intent.amount > run.player.shield;
  return `<div class="intent ${danger ? 'danger' : ''}"><span class="intent-icon">${icons[intent.kind]}</span>
    <span>Next move: <b>${intent.label}</b></span>
    ${danger ? `<span class="intent-warn">Shield ${run.player.shield} won't cover it!</span>` : ''}</div>`;
}

export function renderDuel(run) {
  const duel = run.duel;
  const keeper = duel.keeper;
  const chain = duel.chain;
  return `
  <header class="topbar">
    <div class="brand">🌿 Verdant Gambit</div>
    ${ladderPips(run)}
    <div class="top-actions">
      <span class="score">Score ${run.score}</span>
      <button data-action="help">? Help</button>
      <button data-action="pause">❚❚ Pause</button>
    </div>
  </header>
  <section class="arena">
    <div class="keeper-card" style="--hue:${keeper.hue}">
      <div class="keeper-portrait">${keeper.glyph}</div>
      <div class="keeper-info">
        <h2>${keeper.name}</h2>
        <p>${keeper.title} · Turn ${duel.turn}</p>
        ${hpBar(keeper.hp, keeper.maxHp, 'enemy')}
        <div class="stat-row"><span>⛨ Shield ${keeper.shield}</span><span>Deck ${duel.deck.length}</span><span>Discard ${duel.discard.length}</span></div>
      </div>
      ${intentBanner(run)}
      <div class="keeper-hand" aria-label="Keeper's hand">
        <span>Keeper's hand</span>
        ${[0, 1, 2, 3].map(() => '<span class="card-back">🌿</span>').join('')}
      </div>
    </div>
    <div class="chain-box ${chain > 1 ? 'lit' : ''}">
      <div class="chain-label">Resonance chain</div>
      <div class="chain-pips">${[1, 2, 3, 4].map((n) => `<span class="${n <= chain ? 'on' : ''}">×${n}</span>`).join('')}</div>
      <p>${duel.lastSuit ? `Chain ${suitOf(duel.lastSuit).name} again to grow it` : 'Play same-suit cards in a row to multiply effects'}</p>
    </div>
  </section>
  <section class="player-strip">
    <div class="player-stats">
      <b>You · The Challenger</b>
      ${hpBar(run.player.hp, run.player.maxHp)}
      <div class="stat-row big">
        <span>⛨ Shield <b>${run.player.shield}</b></span>
        <span class="energy">Energy ${'●'.repeat(run.player.energy)}${'○'.repeat(Math.max(0, run.player.maxEnergy - run.player.energy))} <b>${run.player.energy}</b></span>
      </div>
      ${relicRow(run)}
    </div>
    <div class="log">${run.log.slice(0, 4).map((line) => `<p>${line}</p>`).join('')}</div>
    <button class="end-turn" data-action="end">End Turn ⏎</button>
  </section>
  <section class="hand">
    ${duel.hand.map((card, i) => cardHtml(card, i, card.cost <= run.player.energy, duel.lastSuit === card.suit)).join('')}
  </section>`;
}

export function renderTitle(run) {
  return `
  <section class="title-screen">
    <div class="title-suits">${SUITS.map((s) => suitIcon(s.id, 44)).join('')}</div>
    <h1>Verdant Gambit</h1>
    <p class="subtitle">36-Card Greenhouse Duel · 6 Keepers · 18 Relics · Combo ×4 Chains</p>
    <p class="blurb">Duel the keepers of the great glasshouse. Chain same-suit cards to multiply
    damage, shield and healing up to ×4, read each keeper's telegraphed next move, and draft a
    relic after every victory.</p>
    <div class="mode-row">
      <button class="mode primary" data-action="start" data-mode="ladder"><b>🌿 Ladder</b><span>Beat all 6 keepers</span></button>
      <button class="mode" data-action="start" data-mode="endless"><b>♾ Endless</b><span>Echo keepers, chase score</span></button>
      <button class="mode" data-action="start" data-mode="daily"><b>☀ Daily</b><span>Today's seeded ladder</span></button>
    </div>
    <div class="how-row">
      <span><b>1</b> Click a card (or keys 1–6)</span>
      <span><b>2</b> Same suit again = chain ×2 ×3 ×4</span>
      <span><b>3</b> Shield the telegraphed attack</span>
      <span><b>4</b> End Turn with Enter</span>
    </div>
    <button class="ghost" data-action="help">How to play</button>
  </section>`;
}

export function renderDraft(run) {
  return `
  <section class="draft-screen">
    <header class="topbar"><div class="brand">🌿 Verdant Gambit</div>${ladderPips(run)}
      <div class="top-actions"><span class="score">Score ${run.score}</span></div></header>
    <h1 class="draft-title">Keeper defeated! Draft 1 relic</h1>
    <p class="subtitle">You heal 12 HP · next: ${KEEPERS[Math.min(run.keeperIndex + 1, 5)].name} · Your HP ${run.player.hp}/${run.player.maxHp}</p>
    <div class="draft-row">
      ${run.draft.map((r, i) => `<button class="draft-card" data-action="relic" data-id="${r.id}">
        <span class="draft-icon">${r.icon}</span><b>${r.name}</b><span>${r.text}</span>
        <span class="card-key">${i + 1}</span></button>`).join('')}
    </div>
    ${relicRow(run)}
  </section>`;
}

export function renderEnd(run) {
  const won = run.screen === 'victory';
  return `
  <section class="end-screen ${won ? 'won' : 'lost'}">
    <div class="end-badge">${won ? '🏆' : '🍂'}</div>
    <h1>${won ? 'Victory — Heart Tree Blooms!' : 'Defeat — The Glasshouse Dims'}</h1>
    <p class="subtitle">${won
      ? 'All 6 keepers beaten. Verdania names you First Gardener.'
      : `You fell to ${run.duel?.keeper.name ?? 'a keeper'} after ${run.wins} ${run.wins === 1 ? 'victory' : 'victories'}.`}</p>
    <div class="end-stats">
      <span>Keepers beaten <b>${run.wins} / 6</b></span>
      <span>Final score <b>${run.score}</b></span>
      <span>Relics <b>${run.relics.length}</b></span>
      <span>HP left <b>${Math.max(0, run.player.hp)}</b></span>
    </div>
    ${relicRow(run)}
    <div class="mode-row">
      <button class="mode primary" data-action="start" data-mode="${run.mode}"><b>↻ Rematch</b><span>Same mode, fresh deck</span></button>
      <button class="mode" data-action="title"><b>⌂ Title</b><span>Pick another mode</span></button>
    </div>
  </section>`;
}

export function renderHelp() {
  return `<div class="overlay"><div class="panel">
    <h2>How to play Verdant Gambit</h2>
    <ul>
      <li><b>36 cards</b> — 4 suits (Leaf, Sun, Drop, Stone) × ranks 1–9. Cost is the number in the corner; you get 3 Energy per turn and draw 5 cards.</li>
      <li><b>Resonance chain ×4</b> — play a card of the same suit as your previous card this turn and its effect multiplies: ×2, then ×3, then ×4. A different suit resets the chain.</li>
      <li><b>Telegraphed intents</b> — the keeper's next move is always shown. Shield before a big attack, or race them down first.</li>
      <li><b>6 keepers</b> — each stronger than the last. Win a duel to draft 1 of 3 relics from a pool of 18, and heal 12 HP.</li>
      <li><b>3 modes</b> — Ladder, Endless echoes, and a Daily seeded ladder.</li>
      <li><b>Keys</b> — 1–6 play a card, Enter ends the turn, H help, P pause, R rematch.</li>
    </ul>
    <button class="mode primary" data-action="close-help"><b>Back to the duel</b></button>
  </div></div>`;
}

export function renderPause() {
  return `<div class="overlay"><div class="panel">
    <h2>Paused</h2><p>The greenhouse holds its breath.</p>
    <button class="mode primary" data-action="pause"><b>▶ Resume</b></button>
    <button class="mode" data-action="title"><b>⌂ Quit to title</b></button>
  </div></div>`;
}

export function render(run) {
  let html = '';
  if (run.screen === 'title') html = renderTitle(run);
  else if (run.screen === 'duel') html = renderDuel(run);
  else if (run.screen === 'draft') html = renderDraft(run);
  else html = renderEnd(run);
  if (run.help) html += renderHelp();
  else if (run.paused && run.screen === 'duel') html += renderPause();
  return html;
}
