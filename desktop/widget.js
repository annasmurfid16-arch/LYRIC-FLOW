const api = window.lyricFlowDesktop;
const root = document.getElementById('widget');
const title = document.getElementById('title');
const artist = document.getElementById('artist');
const lyric = document.getElementById('lyric');
const mood = document.getElementById('mood');
const time = document.getElementById('time');
const progress = document.querySelector('#progress span');
const playButton = document.getElementById('play');
let expanded = false;
let compactTimer;
let lastState = {};

function setMode(mode) {
  expanded = mode === 'expanded';
  root.classList.toggle('expanded', expanded);
  root.classList.remove('compact');
  clearTimeout(compactTimer);
  if (!expanded) scheduleCompact();
}

function scheduleCompact() {
  clearTimeout(compactTimer);
  compactTimer = setTimeout(() => {
    if (!expanded) root.classList.add('compact');
  }, 8000);
}

function interact() {
  root.classList.remove('compact');
  if (!expanded) scheduleCompact();
}

function render(state) {
  if (!state) return;
  lastState = state;
  title.textContent = state.title || 'No song selected';
  artist.textContent = state.artist || 'Choose a song in LYRIC-FLOW';
  lyric.textContent = state.lyric || 'Your lyrics will appear here';
  mood.textContent = (state.mood || 'romantic').toUpperCase();
  time.textContent = `${formatTime(state.currentTime)} / ${formatTime(state.duration)}`;
  progress.style.width = state.duration ? `${Math.min(100, state.currentTime / state.duration * 100)}%` : '0%';
  playButton.textContent = state.playing ? 'Ⅱ' : '▶';
  root.dataset.mood = state.mood || 'romantic';
}

function formatTime(value) {
  const n = Math.max(0, Number(value) || 0);
  return `${Math.floor(n / 60)}:${Math.floor(n % 60).toString().padStart(2, '0')}`;
}

document.getElementById('play').addEventListener('click', (event) => {
  event.stopPropagation(); interact(); api?.send('lyricflow:command', { type: 'toggle-play' });
});
document.getElementById('previous').addEventListener('click', (event) => {
  event.stopPropagation(); interact(); api?.send('lyricflow:command', { type: 'previous' });
});
document.getElementById('next').addEventListener('click', (event) => {
  event.stopPropagation(); interact(); api?.send('lyricflow:command', { type: 'next' });
});
document.getElementById('compact').addEventListener('click', (event) => {
  event.stopPropagation(); api?.send('lyricflow:command', { type: 'compact' });
});
document.getElementById('hide').addEventListener('click', (event) => {
  event.stopPropagation(); api?.send('lyricflow:command', { type: 'hide-widget' });
});
document.getElementById('pin').addEventListener('click', (event) => {
  event.stopPropagation(); interact();
});
root.addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  api?.send('lyricflow:command', { type: 'expand' });
});
root.addEventListener('pointermove', interact);
root.addEventListener('pointerdown', interact);
api?.onState(render);
api?.onDisplayMode(setMode);
setMode('widget');
