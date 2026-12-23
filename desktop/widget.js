const api = window.lyricFlowDesktop;
const root = document.getElementById('widget');
const title = document.getElementById('title');
const artist = document.getElementById('artist');
const lyric = document.getElementById('lyric');
const sadLyrics = document.getElementById('sad-lyrics');
const sadLyricText = document.getElementById('sad-lyric-text');
const mood = document.getElementById('mood');
const time = document.getElementById('time');
const progress = document.querySelector('#progress span');
const playlistName = document.getElementById('playlist-name');
const playlistSelect = document.getElementById('playlist-select');
const hoverSetting = document.getElementById('hover-setting');
let hoverEnabled = localStorage.getItem('lyricflow-widget-hover') !== 'false';
hoverSetting.checked = hoverEnabled;
hoverSetting.addEventListener('change', () => { hoverEnabled = hoverSetting.checked; localStorage.setItem('lyricflow-widget-hover', String(hoverEnabled)); });
const playButton = document.getElementById('play');
let expanded = false;
let compactTimer;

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
  title.textContent = state.title || 'No song selected';
  artist.textContent = state.artist || 'Choose a song in LYRIC-FLOW';
  const currentLyric = String(state.lyric || '').trim();
  lyric.textContent = currentLyric || 'Your lyrics will appear here';
  mood.textContent = (state.mood || 'romantic').toUpperCase();
  const lists = Array.isArray(state.playlists) ? state.playlists : [];
  const activeId = state.activePlaylistId || 'all';
  const activeList = lists.find((item) => item.id === activeId);
  playlistName.textContent = (activeList?.name || 'ALL SONGS').toUpperCase();
  playlistSelect.replaceChildren(new Option('All songs', 'all'));
  lists.forEach((item) => playlistSelect.add(new Option(item.name, item.id)));
  playlistSelect.value = activeId;

  const isSad = state.mood === 'sad' && Boolean(currentLyric);
  sadLyrics.hidden = !isSad;
  sadLyricText.textContent = currentLyric;
  root.classList.toggle('sad-lyric-mode', isSad);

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
playlistSelect.addEventListener('change', () => { api?.send('lyricflow:command', { type: 'select-playlist', playlistId: playlistSelect.value }); });
document.getElementById('pin').addEventListener('click', (event) => {
  event.stopPropagation(); interact();
});
root.addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  api?.send('lyricflow:command', { type: 'expand' });
});
root.addEventListener('pointermove', interact);
root.addEventListener('mouseenter', () => { if (hoverEnabled) api?.send('lyricflow:command', { type: 'hover-expand' }); });
root.addEventListener('mouseleave', () => { if (hoverEnabled) api?.send('lyricflow:command', { type: 'hover-compact' }); });
root.addEventListener('pointerdown', interact);
api?.onState(render);
api?.onDisplayMode(setMode);
setMode('widget');
