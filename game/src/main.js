// Verdant Gambit — boot, input (mouse + keyboard), modes and staged demo states.
import { createRun, startDuel, playCard, endTurn, pickRelic, greedyTurn } from './engine.js';
import { render } from './ui.js';
import { playSound, ensureAudio } from './audio.js';

const root = document.getElementById('app');
let run = createRun('ladder', 20261219);

function dailySeed() {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

function draw() {
  root.innerHTML = render(run);
}

function startMode(mode) {
  const seed = mode === 'daily' ? dailySeed() : Math.floor(Math.random() * 1e9);
  run = createRun(mode, seed);
  startDuel(run);
  playSound('card');
  draw();
}

function act(action, el) {
  ensureAudio();
  if (action === 'start') startMode(el.dataset.mode || 'ladder');
  else if (action === 'title') { run = createRun('ladder', 20261219); draw(); }
  else if (action === 'play') {
    const events = playCard(run, Number(el.dataset.index));
    if (events) playSound(run.screen === 'victory' || run.screen === 'draft' ? 'win' : 'card');
    draw();
  } else if (action === 'end') {
    endTurn(run);
    playSound(run.screen === 'defeat' ? 'lose' : 'hit');
    draw();
  } else if (action === 'relic') {
    pickRelic(run, el.dataset.id);
    playSound('win');
    draw();
  } else if (action === 'help') { run.help = true; draw(); }
  else if (action === 'close-help') { run.help = false; draw(); }
  else if (action === 'pause') { run.paused = !run.paused; draw(); }
}

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) act(el.dataset.action, el);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { run.help = !run.help; draw(); return; }
  if (key === 'p' || key === 'escape') { run.paused = !run.paused; run.help = false; draw(); return; }
  if (run.help || run.paused) return;
  if (key === 'r' && (run.screen === 'victory' || run.screen === 'defeat')) startMode(run.mode);
  else if (key === 'enter' && run.screen === 'duel') { ensureAudio(); endTurn(run); draw(); }
  else if (/^[1-6]$/.test(key)) {
    const index = Number(key) - 1;
    if (run.screen === 'duel' && run.duel.hand[index]) { ensureAudio(); playCard(run, index); playSound('card'); draw(); }
    else if (run.screen === 'draft' && run.draft[index]) { pickRelic(run, run.draft[index].id); draw(); }
    else if (run.screen === 'title') startMode(['ladder', 'endless', 'daily'][index] || 'ladder');
  }
});

// Staged demo states for screenshots: each one is reached by really playing
// the engine (greedy bot), never by faking DOM. ?shot=cover|draft|victory|help
function stageShot(name) {
  run = createRun('ladder', 20261219);
  startDuel(run);
  if (name === 'cover') {
    // Mid-duel vs Keeper III, staged by really playing: search seeds for a
    // turn-2 state with a lit ×2+ chain, an attack intent telegraphed, a
    // mostly-playable hand and some damage already taken.
    for (let n = 0; n < 400; n++) {
      run = createRun('ladder', 20261219 + n * 131);
      startDuel(run);
      let guard = 0;
      while (run.keeperIndex < 2 && run.screen !== 'defeat' && guard++ < 200) {
        if (run.screen === 'draft') pickRelic(run, run.draft[0].id);
        else greedyTurn(run);
      }
      if (run.screen !== 'duel') continue;
      greedyTurn(run); // turn 1 done; turn-2 intent is now telegraphed
      if (run.screen !== 'duel' || run.duel.intent.kind !== 'attack') continue;
      // Play two same-suit cards so the resonance chain lights up.
      const suits = [...new Set(run.duel.hand.map((c) => c.suit))];
      let chained = false;
      for (const suit of suits) {
        const pair = run.duel.hand.filter((c) => c.suit === suit && c.cost <= 1);
        if (pair.length >= 2) {
          playCard(run, run.duel.hand.indexOf(pair[0]));
          const second = run.duel.hand.findIndex((c) => c.suit === suit && c.cost <= run.player.energy);
          if (second >= 0) { playCard(run, second); chained = run.duel.chain >= 2; }
          break;
        }
      }
      const playable = run.duel.hand.filter((c) => c.cost <= run.player.energy).length;
      if (chained && run.duel.hand.length >= 3 && playable >= 2 && run.player.hp < run.player.maxHp) break;
    }
  } else if (name === 'draft') {
    let guard = 0;
    while (run.screen !== 'draft' && guard++ < 200) greedyTurn(run);
  } else if (name === 'victory') {
    let guard = 0;
    while (run.screen !== 'victory' && run.screen !== 'defeat' && guard++ < 400) {
      if (run.screen === 'draft') pickRelic(run, run.draft[0].id);
      else greedyTurn(run);
    }
  } else if (name === 'help') {
    // Title screen: modes, how-to row and the full inventory line.
    run = createRun('ladder', 20261219);
  }
  draw();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else draw();
