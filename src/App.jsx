import React from 'react';
import PressMode from './PressMode.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Disc3, FileText, FolderOpen, Headphones, Maximize2, AppWindow, Mic2, Pause, Play, SkipBack, SkipForward, Repeat, Repeat1, ListMusic, Sparkles, Volume2, Waves, Film as FilmIcon } from 'lucide-react';

const demoLyrics = [
  { time: 0, text: 'Let the night carry us away' },
  { time: 4, text: 'Past the lights we used to know' },
  { time: 8, text: 'Every little moment stays' },
  { time: 12, text: 'Like a river underneath the glow' },
  { time: 17, text: 'And when the world gets quiet' },
  { time: 21, text: 'I can still feel the sound' },
  { time: 25, text: 'A thousand stars above us' },
  { time: 29, text: 'As the sky keeps turning round' },
  { time: 34, text: 'Stay a little longer' },
  { time: 38, text: 'Let the feeling overflow' },
];

const moods = [
  { id: 'romantic', label: 'Romantic', note: 'Warm moments and togetherness', className: 'mood-romantic' },
  { id: 'sad', label: 'Sad', note: 'Loneliness, rain and heartbreak', className: 'mood-melancholy' },
  { id: 'hiphop', label: 'Hip-Hop', note: 'Bold words, rhythm and raw energy', className: 'mood-hiphop' },
];

function formatTime(value) {
  if (!Number.isFinite(value)) return '0:00';
  return Math.floor(value / 60) + ':' + Math.floor(value % 60).toString().padStart(2, '0');
}

function parseLrc(source) {
  const rows = [];
  for (const rawLine of source.replace(/\uFEFF/g, '').split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g)];
    if (!matches.length) continue;
    const text = rawLine.replace(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g, '').trim();
    if (!text) continue;
    for (const match of matches) {
      rows.push({ time: Number(match[1]) * 60 + Number(match[2]), text });
    }
  }
  return rows.sort((a, b) => a.time - b.time);
}


const SAD_POPUP_MESSAGES = [
  'I hope life has been gentle with you.',
  'There are things I still wish I could tell you.',
  'Some memories never learned how to leave.',
  'I wonder if you remember that little moment too.',
  'I am learning to be okay with the silence.',
  'If I could send one last message, would you read it?',
  'Not every goodbye gets the words it deserves.',
  'Tonight, I miss the version of us that never happened.',
  'I hope you found the peace we could not find together.',
  'Somewhere in another version of this story, we stayed.'
];

const CINEMATIC_DB = 'lyric-flow-cinematic';
const CINEMATIC_STORE = 'clips';

function openCinematicDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(CINEMATIC_DB, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(CINEMATIC_STORE)) request.result.createObjectStore(CINEMATIC_STORE, { keyPath: 'id' });
      if (!request.result.objectStoreNames.contains('songs')) request.result.createObjectStore('songs', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveCinematicClip(clip) {
  const db = await openCinematicDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(CINEMATIC_STORE, 'readwrite');
    tx.objectStore(CINEMATIC_STORE).put(clip);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function readCinematicClips() {
  const db = await openCinematicDB();
  const clips = await new Promise((resolve, reject) => {
    const request = db.transaction(CINEMATIC_STORE, 'readonly').objectStore(CINEMATIC_STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return clips;
}

async function deleteCinematicClip(id) {
  const db = await openCinematicDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(CINEMATIC_STORE, 'readwrite');
    tx.objectStore(CINEMATIC_STORE).delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function saveLibrarySong(song) {
  const db = await openCinematicDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction('songs', 'readwrite');
    tx.objectStore('songs').put(song);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function readLibrarySongs() {
  const db = await openCinematicDB();
  const songs = await new Promise((resolve, reject) => {
    const request = db.transaction('songs', 'readonly').objectStore('songs').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return songs.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

async function deleteLibrarySong(id) {
  const db = await openCinematicDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction('songs', 'readwrite');
    tx.objectStore('songs').delete(id);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export default function App() {
  const audioRef = useRef(null);
  const fileRef = useRef(null);
  const lrcRef = useRef(null);
  const lyricsBoxRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationRef = useRef(null);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [lyrics, setLyrics] = useState(demoLyrics);
  const [lyricsSource, setLyricsSource] = useState('Illustrative demo');
  const [playing, setPlaying] = useState(false);
  const [loopMode, setLoopMode] = useState('off');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [mood, setMood] = useState('romantic');
  const [visualMode, setVisualMode] = useState('mood');
  const [manualMood, setManualMood] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0.12);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [appVersion, setAppVersion] = useState('0.2.1');
  const [latestAppVersion, setLatestAppVersion] = useState(null);
  const [updateStatus, setUpdateStatus] = useState({ status: 'checking' });
  const [updateBusy, setUpdateBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackArtist, setTrackArtist] = useState('');
  const [lyricsStatus, setLyricsStatus] = useState('Choose a song to search for synced lyrics.');
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsSettingsOpen, setLyricsSettingsOpen] = useState(true);
  const [lyricsRefresh, setLyricsRefresh] = useState(0);
  const [lyricOffset, setLyricOffset] = useState(0);
  const cinematicInputRef = useRef(null);
  const cinematicVideoRef = useRef(null);
  const lastCinematicGapRef = useRef(null);
  const [cinematicScene, setCinematicScene] = useState(null);
  const [romanticClip, setRomanticClip] = useState(null);
  const [romanticBackgroundClip, setRomanticBackgroundClip] = useState(null);
  const [sadBackgroundClip, setSadBackgroundClip] = useState(null);
  const [sadTone, setSadTone] = useState('auto');
  const [sadPopupMessage, setSadPopupMessage] = useState('');
  const [sadPopupSource, setSadPopupSource] = useState('thought');
  const sadPopupTimingRef = useRef({ nextAt: null, hideAt: null, lastIndex: -1 });
  const sadBackgroundTimingRef = useRef({ nextAt: null, until: null });
  const [romanticScene, setRomanticScene] = useState('auto');
  const romanticBackgroundTimingRef = useRef({ nextAt: null, until: null });
  const lastRomanticSwitchRef = useRef(-1);
  const [lyricSpot, setLyricSpot] = useState({ left: '50%', top: '82%' });
  const [cinematicClips, setCinematicClips] = useState([]);
  const [clipsLoading, setClipsLoading] = useState(true);
  const [clipMessage, setClipMessage] = useState('');
  const [trimEditor, setTrimEditor] = useState(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [trimDuration, setTrimDuration] = useState(0);
  const [trimBusy, setTrimBusy] = useState(false);
  const [librarySongs, setLibrarySongs] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryMessage, setLibraryMessage] = useState('');
  const [savedSongId, setSavedSongId] = useState(null);
  const [playlists, setPlaylists] = useState(() => { try { return JSON.parse(localStorage.getItem('lyricflow-playlists') || '[]'); } catch { return []; } });
  const [activePlaylistId, setActivePlaylistId] = useState('all');
  const [playlistName, setPlaylistName] = useState('');
  const skipLyricsLookupRef = useRef(false);

  useEffect(() => { localStorage.setItem('lyricflow-playlists', JSON.stringify(playlists)); }, [playlists]);

  useEffect(() => {
    const desktop = window.lyricFlowDesktop;
    if (!desktop) { setUpdateStatus({ status: 'browser' }); return undefined; }
    let active = true;
    desktop.getAppVersion?.().then((version) => { if (active && version) setAppVersion(version); }).catch(() => {});
    const unsubscribe = desktop.onUpdateStatus?.((next) => {
      if (!active) return;
      setUpdateStatus(next);
      if (next?.version) setLatestAppVersion(next.version);
      if (next?.status === 'current') setLatestAppVersion(null);
    });
    desktop.checkForUpdates?.().catch((error) => { if (active) setUpdateStatus({ status: 'error', message: error.message }); });
    return () => { active = false; unsubscribe?.(); };
  }, []);

  const checkAppUpdates = async () => {
    const desktop = window.lyricFlowDesktop;
    if (!desktop?.checkForUpdates) return;
    setUpdateBusy(true);
    setUpdateStatus({ status: 'checking' });
    try { await desktop.checkForUpdates(); }
    catch (error) { setUpdateStatus({ status: 'error', message: error.message }); }
    finally { setUpdateBusy(false); }
  };



  const activeIndex = useMemo(() => {
    let index = -1;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (currentTime >= lyrics[i].time + lyricOffset) index = i;
    }
    return index;
  }, [currentTime, lyrics, lyricOffset]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onSeeked = () => setCurrentTime(audio.currentTime || 0);
    const onDuration = () => setDuration(audio.duration || 0);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('loadedmetadata', onDuration);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('loadedmetadata', onDuration);
    };
  }, [fileUrl]);

  useEffect(() => {
    if (!fileUrl) return undefined;
    return () => URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  useEffect(() => {
    let cancelled = false;
    let loadedUrls = [];
    const loadSavedCinematicClips = async () => {
      try {
        if (!('indexedDB' in window)) throw new Error('IndexedDB is unavailable');
        const saved = await readCinematicClips();
        if (cancelled) return;
        const hydrated = saved.map((clip) => {
          const url = URL.createObjectURL(clip.blob);
          loadedUrls.push(url);
          return { ...clip, url };
        });
        setCinematicClips(hydrated);
        setClipMessage(hydrated.length ? `${hydrated.length} klip tersimpan berhasil dimuat.` : '');
      } catch (error) {
        if (!cancelled) setClipMessage('Koleksi gagal dimuat dari penyimpanan browser. Coba refresh halaman.');
      } finally {
        if (!cancelled) setClipsLoading(false);
      }
    };
    loadSavedCinematicClips();
    return () => {
      cancelled = true;
      loadedUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let urls = [];
    const loadLibrary = async () => {
      try {
        const saved = await readLibrarySongs();
        if (cancelled) return;
        const hydrated = saved.map((song) => {
          const url = URL.createObjectURL(song.blob);
          urls.push(url);
          return { ...song, url };
        });
        setLibrarySongs(hydrated);
      } catch {
        if (!cancelled) setLibraryMessage('Library gagal dimuat dari penyimpanan browser.');
      } finally {
        if (!cancelled) setLibraryLoading(false);
      }
    };
    loadLibrary();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);


  useEffect(() => {
    if (skipLyricsLookupRef.current) return;
    if (!fileUrl || !duration || !trackTitle.trim()) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      setLyricsLoading(true);
      setLyricsStatus('Searching synced lyrics online…');
      try {
        let result = null;
        if (trackArtist.trim()) {
          const params = new URLSearchParams({ track_name: trackTitle.trim(), artist_name: trackArtist.trim(), duration: String(Math.round(duration)) });
          const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
          result = response.ok ? await response.json() : null;
        }
        if (!result?.syncedLyrics) {
          const searchParams = new URLSearchParams({ track_name: trackTitle.trim() });
          if (trackArtist.trim()) searchParams.set('artist_name', trackArtist.trim());
          const searchResponse = await fetch(`https://lrclib.net/api/search?${searchParams.toString()}`);
          const matches = searchResponse.ok ? await searchResponse.json() : [];
          const timed = Array.isArray(matches) ? matches.filter((item) => item.syncedLyrics) : [];
          result = timed.sort((a, b) => Math.abs((a.duration || 0) - duration) - Math.abs((b.duration || 0) - duration))[0] || null;
        }
        if (cancelled) return;
        if (result?.syncedLyrics) {
          const parsed = parseLrc(result.syncedLyrics);
          if (parsed.length) {
            setLyrics(parsed);
            setLyricOffset(0);
            setLyricsSource(`${result.trackName || trackTitle} — ${result.artistName || trackArtist || 'artist matched automatically'}`);
            if (!trackArtist.trim() && result.artistName) setTrackArtist(result.artistName);
            setLyricsStatus(`Synced lyrics found · ${parsed.length} lines`);
          } else {
            setLyricsStatus('A lyrics match was found, but it has no usable timestamps.');
          }
        } else {
          setLyricsStatus('No synced lyrics found. Check the title and artist, then try again.');
        }
      } catch {
        if (!cancelled) setLyricsStatus('Could not reach the lyrics service. Check your internet connection.');
      } finally {
        if (!cancelled) setLyricsLoading(false);
      }
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [fileUrl, duration, trackTitle, trackArtist, lyricsRefresh]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);


  useEffect(() => {
    const timing = romanticBackgroundTimingRef.current;
    if (mood !== 'romantic' || !playing || !duration) {
      setRomanticBackgroundClip(null);
      timing.nextAt = null;
      timing.until = null;
      return;
    }
    if (timing.nextAt === null && timing.until === null && !romanticBackgroundClip) {
      timing.nextAt = currentTime + 5 + Math.random() * 5;
    }

    if (romanticBackgroundClip && timing.until !== null && currentTime >= timing.until) {
      setRomanticBackgroundClip(null);
      timing.until = null;
      timing.nextAt = currentTime + 22 + Math.random() * 20;
      return;
    }

    if (!romanticBackgroundClip && timing.nextAt === null) {
      timing.nextAt = currentTime + 8 + Math.random() * 12;
    }
    if (!romanticBackgroundClip && currentTime >= timing.nextAt) {
      const candidates = cinematicClips.filter((clip) =>
        clip.mood === 'romantic' && (!clip.songId || clip.songId === savedSongId)
      );
      const moodFallbacks = cinematicClips.filter((clip) => clip.mood === 'romantic' && !clip.songId);
      const availableClips = candidates.length ? candidates : moodFallbacks;
      if (availableClips.length) {
        const clip = availableClips[Math.floor(Math.random() * availableClips.length)];
        setRomanticBackgroundClip(clip);
        timing.until = currentTime + 8 + Math.random() * 5;
      } else {
        timing.nextAt = currentTime + 20;
      }
    }
  }, [currentTime, playing, duration, mood, cinematicClips, savedSongId, romanticBackgroundClip]);

  useEffect(() => {
    const timing = sadBackgroundTimingRef.current;
    if (mood !== 'sad' || !playing || !duration) {
      setSadBackgroundClip(null); timing.nextAt = null; timing.until = null; return;
    }
    if (timing.nextAt === null && timing.until === null && !sadBackgroundClip) timing.nextAt = currentTime + 5 + Math.random() * 5;
    if (sadBackgroundClip && timing.until !== null && currentTime >= timing.until) {
      setSadBackgroundClip(null); timing.until = null; timing.nextAt = currentTime + 22 + Math.random() * 20; return;
    }
    if (!sadBackgroundClip && timing.nextAt === null) timing.nextAt = currentTime + 8 + Math.random() * 12;
    if (!sadBackgroundClip && currentTime >= timing.nextAt) {
      const candidates = cinematicClips.filter((clip) => clip.mood === 'sad' && (!clip.songId || clip.songId === savedSongId));
      const moodFallbacks = cinematicClips.filter((clip) => clip.mood === 'sad' && !clip.songId);
      const availableClips = candidates.length ? candidates : moodFallbacks;
      if (availableClips.length) {
        setSadBackgroundClip(availableClips[Math.floor(Math.random() * availableClips.length)]);
        timing.until = currentTime + 8 + Math.random() * 5;
      } else timing.nextAt = currentTime + 20;
    }
  }, [currentTime, playing, duration, mood, cinematicClips, savedSongId, sadBackgroundClip]);

  useEffect(() => {
    const timing = sadPopupTimingRef.current;
    if (mood !== 'sad' || !playing || !duration) {
      timing.nextAt = null;
      timing.hideAt = null;
      setSadPopupMessage('');
      setSadPopupSource('thought');
      return;
    }
    if (timing.nextAt === null) timing.nextAt = currentTime + 9 + Math.random() * 7;
    if (sadPopupMessage && timing.hideAt !== null && currentTime >= timing.hideAt) {
      setSadPopupMessage('');
      timing.hideAt = null;
      timing.nextAt = currentTime + 18 + Math.random() * 18;
      return;
    }
    if (!sadPopupMessage && currentTime >= timing.nextAt) {
      const availableLyrics = activeIndex >= 0 ? lyrics.slice(Math.max(0, activeIndex - 8), activeIndex + 1).filter((line) => line.text?.trim()) : [];
      const showLyric = availableLyrics.length > 0 && Math.random() < 0.58;
      if (showLyric) {
        const lyricLine = availableLyrics[Math.floor(Math.random() * availableLyrics.length)];
        setSadPopupMessage(lyricLine.text);
        setSadPopupSource('lyric');
      } else {
        let index = Math.floor(Math.random() * SAD_POPUP_MESSAGES.length);
        if (SAD_POPUP_MESSAGES.length > 1 && index === timing.lastIndex) index = (index + 1) % SAD_POPUP_MESSAGES.length;
        timing.lastIndex = index;
        setSadPopupMessage(SAD_POPUP_MESSAGES[index]);
        setSadPopupSource('thought');
      }
      timing.hideAt = currentTime + 5.5;
    }
  }, [currentTime, mood, playing, duration, sadPopupMessage, lyrics, activeIndex]);

  useEffect(() => {
    if (mood === 'romantic' || mood === 'sad' || !playing || !duration || !lyrics.length) {
      setCinematicScene(null);
      lastCinematicGapRef.current = null;
      return;
    }

    let gap = null;
    const firstLine = lyrics[0];
    const lastIndex = lyrics.length - 1;
    const lastLine = lyrics[lastIndex];

    // Intro: from the beginning of the song until just before the first lyric.
    if (currentTime < firstLine.time && firstLine.time >= 10) {
      gap = { gapStart: 0, gapEnd: firstLine.time - 1, gapKey: `intro-${mood}` };
    } else if (activeIndex >= 0 && activeIndex < lastIndex) {
      const currentLine = lyrics[activeIndex];
      const nextLine = lyrics[activeIndex + 1];
      if (nextLine.time - currentLine.time >= 10) {
        gap = {
          gapStart: currentLine.time + 4,
          gapEnd: nextLine.time - 1,
          gapKey: `gap-${activeIndex}-${mood}`,
        };
      }
    } else if (activeIndex === lastIndex && duration - lastLine.time >= 10) {
      // Outro: continue with a cinematic scene after the final lyric.
      gap = { gapStart: lastLine.time + 4, gapEnd: duration, gapKey: `outro-${mood}` };
    }

    if (!gap || currentTime < gap.gapStart || currentTime >= gap.gapEnd) {
      setCinematicScene(null);
      return;
    }
    if (lastCinematicGapRef.current === gap.gapKey) return;

    const candidates = cinematicClips.filter((clip) => clip.mood === mood && (!clip.songId || clip.songId === savedSongId));
    if (!candidates.length) {
      setCinematicScene(null);
      return;
    }
    const clip = candidates[Math.floor(Math.random() * candidates.length)];
    lastCinematicGapRef.current = gap.gapKey;
    setCinematicScene({ clip, ...gap, sourceOffset: null });
  }, [currentTime, activeIndex, lyrics, playing, duration, mood, cinematicClips, savedSongId]);

  useEffect(() => {
    const video = cinematicVideoRef.current;
    if (mood !== 'romantic' || !playing || !romanticClip || !video) return;
    const start = Math.max(0, romanticClip.trimStart || 0);
    const end = romanticClip.trimEnd && romanticClip.trimEnd > start ? romanticClip.trimEnd : (video.duration || Infinity);
    const keepInsideTrim = () => {
      if (video.currentTime < start || video.currentTime >= end) video.currentTime = start;
    };
    video.addEventListener('timeupdate', keepInsideTrim);
    if (video.readyState >= 1) keepInsideTrim();
    else video.addEventListener('loadedmetadata', keepInsideTrim, { once: true });
    return () => {
      video.removeEventListener('timeupdate', keepInsideTrim);
      video.removeEventListener('loadedmetadata', keepInsideTrim);
    };
  }, [mood, playing, romanticClip]);

  // First-pass smart placement: sample four regions of the current video frame
  // and place the lyric in the region with the least visual texture/contrast.
  useEffect(() => {
    if (mood !== 'romantic' || !romanticClip || activeIndex < 0) return;
    let frameRequest = 0;
    let cancelled = false;
    const video = cinematicVideoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 90;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const candidates = [
      { left: '50%', top: '18%', x: 0.25, y: 0.04 },
      { left: '50%', top: '82%', x: 0.25, y: 0.72 },
      { left: '22%', top: '50%', x: 0.02, y: 0.34 },
      { left: '78%', top: '50%', x: 0.48, y: 0.34 },
    ];
    const scoreRegion = (pixels, x0, y0, w, h) => {
      let sum = 0;
      let sumSq = 0;
      let edges = 0;
      let count = 0;
      const gray = (x, y) => {
        const i = (y * canvas.width + x) * 4;
        return (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114);
      };
      const sx = Math.max(1, Math.floor(w / 12));
      const sy = Math.max(1, Math.floor(h / 8));
      for (let y = y0; y < y0 + h; y += sy) {
        for (let x = x0; x < x0 + w; x += sx) {
          const value = gray(x, y);
          sum += value;
          sumSq += value * value;
          if (x + sx < canvas.width) edges += Math.abs(value - gray(Math.min(canvas.width - 1, x + sx), y));
          if (y + sy < canvas.height) edges += Math.abs(value - gray(x, Math.min(canvas.height - 1, y + sy)));
          count += 1;
        }
      }
      const mean = sum / Math.max(1, count);
      const variance = Math.max(0, sumSq / Math.max(1, count) - mean * mean);
      return Math.sqrt(variance) + edges / Math.max(1, count) * 0.35;
    };
    const inspect = () => {
      if (cancelled) return;
      if (!video || video.readyState < 2 || !video.videoWidth) {
        frameRequest = requestAnimationFrame(inspect);
        return;
      }
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const scored = candidates.map((candidate) => ({
          ...candidate,
          score: scoreRegion(pixels, Math.round(candidate.x * canvas.width), Math.round(candidate.y * canvas.height), 40, 20),
        })).sort((x, y) => x.score - y.score);
        if (!cancelled && scored[0]) setLyricSpot({ left: scored[0].left, top: scored[0].top });
      } catch {
        if (!cancelled) setLyricSpot({ left: '50%', top: '82%' });
      }
    };
    frameRequest = requestAnimationFrame(inspect);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRequest);
    };
  }, [mood, romanticClip, activeIndex]);

  useEffect(() => {
    const video = cinematicVideoRef.current;
    if (!video || !cinematicScene) return;
    const syncVideo = () => {
      if (!video.duration || !Number.isFinite(video.duration)) return;
      const trimStart = Math.max(0, cinematicScene.clip.trimStart || 0);
      const trimEnd = Math.min(video.duration, cinematicScene.clip.trimEnd || video.duration);
      const clipLength = Math.max(0.1, trimEnd - trimStart);
      const length = cinematicScene.gapEnd - cinematicScene.gapStart;
      const maxOffset = Math.max(0, clipLength - Math.min(length, clipLength));
      if (cinematicScene.sourceOffset == null) {
        const offset = Math.random() * maxOffset;
        setCinematicScene((scene) => scene?.gapKey === cinematicScene.gapKey ? { ...scene, sourceOffset: offset } : scene);
        return;
      }
      const elapsed = Math.max(0, currentTime - cinematicScene.gapStart);
      const target = trimStart + ((cinematicScene.sourceOffset + elapsed) % clipLength);
      if (Math.abs(video.currentTime - target) > 0.45) video.currentTime = target;
      if (playing) video.play().catch(() => {});
      else video.pause();
    };
    if (video.readyState >= 1) syncVideo();
    else video.addEventListener('loadedmetadata', syncVideo, { once: true });
    return () => video.removeEventListener('loadedmetadata', syncVideo);
  }, [cinematicScene, currentTime, playing]);

  // Intentionally do not auto-scroll the document or lyric panel when the active line changes.

  useEffect(() => () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
  }, []);

  const startAudioAnalysis = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setMessage('Audio visualizer is not supported in this browser. Playback still works.');
      return;
    }
    try {
      if (!audioContextRef.current) {
        const context = new AudioContextClass();
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        const source = context.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(context.destination);
        audioContextRef.current = context;
        analyserRef.current = analyser;
        sourceRef.current = source;
      }
      await audioContextRef.current.resume();
      const analyser = analyserRef.current;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const sample = () => {
        analyser.getByteFrequencyData(data);
        const average = data.reduce((sum, value) => sum + value, 0) / (data.length * 255);
        setAudioLevel(Math.max(0.035, Math.min(1, average * 2.5)));
        animationRef.current = requestAnimationFrame(sample);
      };
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      sample();
    } catch {
      setMessage('Could not start audio analysis. You can still listen to the selected file.');
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !fileUrl) {
      fileRef.current?.click();
      return;
    }
    if (playing) {
      audio.pause();
      setPlaying(false);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    } else {
      try {
        await startAudioAnalysis();
        await audio.play();
        setPlaying(true);
        setMessage('');
      } catch {
        setPlaying(false);
        setMessage('The audio could not be played. Try another file format.');
      }
    }
  };

  const loadFile = (event) => {
    skipLyricsLookupRef.current = false;
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith('audio/')) {
      setMessage('Please choose a valid audio file.');
      return;
    }
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    // A newly selected audio file is a new library entry, never overwrite the last played item.
    setSavedSongId(null);
    setFile(selected);
    const baseName = selected.name.replace(/\.[^/.]+$/, '');
    const nameParts = baseName.split(/\s+-\s+/);
    if (nameParts.length >= 2) {
      setTrackTitle(nameParts.slice(0, -1).join(' - '));
      setTrackArtist(nameParts[nameParts.length - 1]);
    } else {
      setTrackTitle(baseName);
      setTrackArtist('');
    }
    setLyrics(demoLyrics);
    setLyricOffset(0);
    setLyricsSource('Illustrative demo');
    setLyricsStatus('Reading audio duration before searching…');
    setFileUrl(URL.createObjectURL(selected));
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setMessage('');
    event.target.value = '';
  };

  const saveCurrentSongToLibrary = async () => {
    if (!file) {
      setLibraryMessage('Pilih lagu terlebih dahulu.');
      return;
    }
    const id = savedSongId || (window.crypto?.randomUUID?.() || `song-${Date.now()}`);
    const record = {
      id,
      title: trackTitle.trim() || file.name.replace(/\\.[^/.]+$/, ''),
      artist: trackArtist.trim(),
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      blob: file,
      lyrics: Array.isArray(lyrics) ? lyrics : [],
      lyricsSource,
      lyricOffset,
      duration: duration || 0,
      savedAt: Date.now(),
    };
    try {
      await saveLibrarySong(record);
      setLibrarySongs((current) => {
        const previous = current.find((song) => song.id === id);
        if (previous?.url) URL.revokeObjectURL(previous.url);
        const next = { ...record, url: URL.createObjectURL(record.blob) };
        return [next, ...current.filter((song) => song.id !== id)];
      });
      setSavedSongId(id);
      setLibraryMessage('Lagu dan lirik berhasil disimpan di My Library.');
    } catch {
      setLibraryMessage('Gagal menyimpan lagu. Periksa ruang penyimpanan browser.');
    }
  };

  const playLibrarySong = async (song) => {
    try {
      if (audioRef.current) audioRef.current.pause();
      if (fileUrl) URL.revokeObjectURL(fileUrl);
      const restoredFile = new File([song.blob], song.fileName || `${song.title}.mp3`, { type: song.mimeType || song.blob.type || 'audio/mpeg' });
      const nextUrl = URL.createObjectURL(restoredFile);
      skipLyricsLookupRef.current = true;
      setFile(restoredFile);
      setFileUrl(nextUrl);
      setTrackTitle(song.title || '');
      setTrackArtist(song.artist || '');
      setLyrics(song.lyrics || []);
      setLyricOffset(Number(song.lyricOffset) || 0);
      setLyricsSource(song.lyricsSource || 'Saved lyrics');
      setLyricsStatus(`Lirik tersimpan dimuat · ${(song.lyrics || []).length} baris`);
      setDuration(song.duration || 0);
      setCurrentTime(0);
      setSavedSongId(song.id);
      setPlaying(false);
      await new Promise((resolve) => window.setTimeout(resolve, 120));
      await startAudioAnalysis();
      await audioRef.current?.play();
      setPlaying(true);
      setMessage('');
      setLibraryMessage(`Memutar ${song.title}.`);
    } catch {
      setPlaying(false);
      setLibraryMessage('Lagu gagal diputar. Coba pilih file audio lain.');
    }
  };

  const visiblePlaylistSongs = activePlaylistId === 'all' ? librarySongs : librarySongs.filter((song) => playlists.find((list) => list.id === activePlaylistId)?.songIds?.includes(song.id));
  const createPlaylist = () => { const name = playlistName.trim(); if (!name) return; setPlaylists((current) => [...current, { id: `playlist-${Date.now()}`, name, songIds: [] }]); setPlaylistName(''); };
  const addSongToPlaylist = (playlistId, songId) => setPlaylists((current) => current.map((list) => list.id === playlistId ? { ...list, songIds: [...new Set([...(list.songIds || []), songId])] } : list));
  const removeSongFromPlaylist = (playlistId, songId) => setPlaylists((current) => current.map((list) => list.id === playlistId ? { ...list, songIds: (list.songIds || []).filter((id) => id !== songId) } : list));
  const deletePlaylist = (playlistId) => { setPlaylists((current) => current.filter((list) => list.id !== playlistId)); if (activePlaylistId === playlistId) setActivePlaylistId('all'); };

  const playQueueTrack = async (song) => {
    if (!song) return;
    await playLibrarySong(song);
  };

  const skipToNextTrack = async () => {
    const queue = visiblePlaylistSongs;
    if (!queue.length) {
      const audio = audioRef.current;
      if (audio && duration) { audio.currentTime = 0; await audio.play().catch(() => {}); setPlaying(true); }
      return;
    }
    const currentIndex = queue.findIndex((song) => song.id === savedSongId);
    const nextIndex = currentIndex < 0 ? 0 : currentIndex + 1;
    if (nextIndex < queue.length) await playQueueTrack(queue[nextIndex]);
    else if (loopMode === 'all') await playQueueTrack(queue[0]);
    else setPlaying(false);
  };

  const returnToPreviousTrack = async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const queue = visiblePlaylistSongs;
    if (!queue.length) {
      if (audio) { audio.currentTime = 0; setCurrentTime(0); }
      return;
    }
    const currentIndex = queue.findIndex((song) => song.id === savedSongId);
    const previousIndex = currentIndex > 0 ? currentIndex - 1 : (currentIndex === 0 && loopMode === 'all' ? queue.length - 1 : -1);
    if (previousIndex >= 0) await playQueueTrack(queue[previousIndex]);
    else if (audio) { audio.currentTime = 0; setCurrentTime(0); }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const onEnded = async () => {
      if (loopMode === 'one') {
        audio.currentTime = 0;
        try { await audio.play(); setPlaying(true); } catch { setPlaying(false); }
        return;
      }
      const queue = visiblePlaylistSongs;
      const currentIndex = queue.findIndex((song) => song.id === savedSongId);
      // Songs outside the active library/playlist queue should simply stop.
      if (currentIndex >= 0 && currentIndex + 1 < queue.length) {
        await playLibrarySong(queue[currentIndex + 1]);
        return;
      }
      if (currentIndex >= 0 && loopMode === 'all' && queue.length > 0) {
        await playLibrarySong(queue[0]);
        return;
      }
      // End of queue: stop here unless Repeat All is enabled.
      setPlaying(false);
    };
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [fileUrl, visiblePlaylistSongs, savedSongId, loopMode]);

  const removeLibrarySong = async (id) => {
    try {
      await deleteLibrarySong(id);
      setLibrarySongs((current) => {
        const removed = current.find((song) => song.id === id);
        if (removed?.url) URL.revokeObjectURL(removed.url);
        return current.filter((song) => song.id !== id);
      });
      if (savedSongId === id) setSavedSongId(null);
      setLibraryMessage('Lagu dihapus dari My Library.');
    } catch {
      setLibraryMessage('Lagu gagal dihapus.');
    }
  };

  const loadLyrics = async (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    try {
      const parsed = parseLrc(await selected.text());
      if (!parsed.length) {
        setMessage('No timestamped lines found. Please use a standard .lrc file.');
      } else {
        setLyrics(parsed);
        setLyricOffset(0);
        setLyricsSource(selected.name);
        setMessage(parsed.length + ' timed lyric lines loaded.');
      }
    } catch {
      setMessage('Could not read that lyrics file.');
    }
    event.target.value = '';
  };

  const seek = (event) => {
    const next = Number(event.target.value);
    if (audioRef.current) audioRef.current.currentTime = next;
    setCurrentTime(next);
  };

  const jump = (amount) => {
    if (audioRef.current) audioRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + amount));
  };

  const openFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
      setIsFullscreen(Boolean(document.fullscreenElement));
    } catch {
      setIsFullscreen(false);
    }
  };


  const addCinematicClips = async (event) => {
    const selected = Array.from(event.target.files || []);
    const videos = selected.filter((item) => item.type === 'video/mp4' || item.name.toLowerCase().endsWith('.mp4'));
    if (!videos.length) {
      setClipMessage('Pilih file video MP4 terlebih dahulu.');
      event.target.value = '';
      return;
    }
    try {
      const added = [];
      for (const video of videos) {
        const clip = {
          id: (window.crypto?.randomUUID?.() || `clip-${Date.now()}-${Math.random().toString(16).slice(2)}`),
          name: video.name,
          mood,
          blob: video,
          addedAt: Date.now(),
          trimStart: 0,
          trimEnd: null,
        };
        await saveCinematicClip(clip);
        added.push({ ...clip, url: URL.createObjectURL(video) });
      }
      setCinematicClips((current) => [...current, ...added]);
      setClipMessage(`${added.length} klip MP4 berhasil ditambahkan dan disimpan di browser ini.`);
    } catch {
      setClipMessage('Gagal menyimpan klip. Coba file yang lebih kecil atau periksa ruang penyimpanan browser.');
    }
    event.target.value = '';
  };

  const changeClipMood = async (id, nextMood) => {
    const clip = cinematicClips.find((item) => item.id === id);
    if (!clip) return;
    const updated = { ...clip, mood: nextMood };
    try {
      await saveCinematicClip({ id: updated.id, name: updated.name, mood: updated.mood, songId: updated.songId || null, blob: updated.blob, addedAt: updated.addedAt, trimStart: updated.trimStart ?? 0, trimEnd: updated.trimEnd ?? null });
      setCinematicClips((current) => current.map((item) => item.id === id ? updated : item));
    } catch {
      setClipMessage('Mood klip gagal disimpan.');
    }
  };

  const changeClipAssignment = async (id, songId) => {
    const clip = cinematicClips.find((item) => item.id === id);
    if (!clip) return;
    const updated = { ...clip, songId: songId || null };
    try {
      await saveCinematicClip({
        id: updated.id, name: updated.name, mood: updated.mood, songId: updated.songId,
        blob: updated.blob, addedAt: updated.addedAt,
        trimStart: updated.trimStart ?? 0, trimEnd: updated.trimEnd ?? null,
      });
      setCinematicClips((current) => current.map((item) => item.id === id ? updated : item));
      setClipMessage(songId ? 'Klip khusus lagu berhasil disimpan.' : 'Klip sekarang bebas dipakai untuk semua lagu pada mood ini.');
      lastCinematicGapRef.current = null;
    } catch {
      setClipMessage('Pengaturan penggunaan klip gagal disimpan.');
    }
  };

  const openTrimEditor = (clip) => {
    setTrimEditor(clip);
    setTrimStart(0);
    setTrimEnd(0);
    setTrimDuration(0);
  };

  const saveTrimmedClip = async () => {
    if (!trimEditor || trimEnd <= trimStart || trimEnd > trimDuration + 0.05) {
      setClipMessage('Pilih rentang potongan yang valid.');
      return;
    }
    if (!window.MediaRecorder) {
      setClipMessage('Browser ini belum mendukung pemotongan video langsung. Coba Chrome versi terbaru.');
      return;
    }

    setTrimBusy(true);
    setClipMessage('Menyiapkan pemotongan video…');
    let video;
    let recorder;
    let stream;
    let objectUrl;
    try {
      // Use the browser's native MediaRecorder instead of loading FFmpeg/WASM
      // from a CDN. This avoids the failing ffmpeg-core.js worker import.
      video = document.createElement('video');
      video.preload = 'auto';
      video.playsInline = true;
      video.muted = false;
      video.volume = 0;
      objectUrl = URL.createObjectURL(trimEditor.blob);
      video.src = objectUrl;

      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Video sumber tidak bisa dibaca browser.'));
      });

      if (typeof video.captureStream !== 'function' && typeof video.mozCaptureStream !== 'function') {
        throw new Error('Browser tidak mendukung captureStream. Gunakan Chrome terbaru.');
      }
      const capture = video.captureStream || video.mozCaptureStream;
      video.currentTime = trimStart;
      await new Promise((resolve, reject) => {
        video.onseeked = resolve;
        video.onerror = () => reject(new Error('Gagal menuju titik awal potongan.'));
      });

      stream = capture.call(video);
      if (!stream.getVideoTracks().length) throw new Error('Stream video tidak tersedia.');
      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        .find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error('Format rekaman video tidak didukung browser.');

      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType });
      const recorded = new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size) chunks.push(event.data);
        };
        recorder.onerror = () => reject(new Error('Perekaman potongan video gagal.'));
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      const stopAtEnd = () => {
        if (video.currentTime >= trimEnd || video.ended) {
          video.pause();
          if (recorder.state !== 'inactive') recorder.stop();
        }
      };
      video.addEventListener('timeupdate', stopAtEnd);
      recorder.start(250);
      setClipMessage('Sedang merekam bagian yang dipilih… tunggu sampai selesai.');
      await video.play();
      const trimmedBlob = await recorded;
      video.removeEventListener('timeupdate', stopAtEnd);
      if (trimmedBlob.size < 1024) throw new Error('Hasil potongan kosong. Coba rentang yang lebih panjang.');

      const updated = {
        ...trimEditor,
        name: trimEditor.name.replace(/\\.(mp4|mov|m4v|webm)$/i, '') + '.webm',
        blob: trimmedBlob,
        trimStart: 0,
        trimEnd: null,
        addedAt: Date.now(),
      };
      await saveCinematicClip(updated);
      const nextUrl = URL.createObjectURL(trimmedBlob);
      setCinematicClips((current) => current.map((item) =>
        item.id === trimEditor.id ? { ...updated, url: nextUrl } : item
      ));
      setRomanticClip((current) =>
        current?.id === trimEditor.id ? { ...updated, url: nextUrl } : current
      );
      setTrimEditor(null);
      setClipMessage('Berhasil! Klip lama sudah diganti dengan hasil potongan WEBM.');
      window.setTimeout(() => URL.revokeObjectURL(trimEditor.url), 1500);
    } catch (error) {
      const detail = error?.message || String(error);
      setClipMessage(`Gagal mengganti klip: ${detail.slice(0, 180)}`);
    } finally {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setTrimBusy(false);
    }
  };

  const updateClipTrim = async (id, field, rawValue) => {
    const clip = cinematicClips.find((item) => item.id === id);
    if (!clip) return;
    const value = field === 'trimEnd' && (rawValue === null || rawValue === '') ? null : Math.max(0, Number(rawValue) || 0);
    const updated = { ...clip, [field]: value };
    if (field === 'trimStart' && updated.trimEnd != null && value >= updated.trimEnd) {
      updated.trimEnd = value + 1;
    }
    if (field === 'trimEnd' && value != null && value <= (updated.trimStart || 0)) {
      updated.trimStart = Math.max(0, value - 1);
    }
    try {
      await saveCinematicClip({ id: updated.id, name: updated.name, mood: updated.mood, blob: updated.blob, addedAt: updated.addedAt, trimStart: updated.trimStart ?? 0, trimEnd: updated.trimEnd ?? null });
      setCinematicClips((current) => current.map((item) => item.id === id ? updated : item));
      setClipMessage('Rentang klip berhasil disimpan.');
    } catch {
      setClipMessage('Rentang klip gagal disimpan.');
    }
  };

  const resetClipTrim = async (id) => {
    const clip = cinematicClips.find((item) => item.id === id);
    if (!clip) return;
    const updated = { ...clip, trimStart: 0, trimEnd: null };
    try {
      await saveCinematicClip({ id: updated.id, name: updated.name, mood: updated.mood, blob: updated.blob, addedAt: updated.addedAt, trimStart: 0, trimEnd: null });
      setCinematicClips((current) => current.map((item) => item.id === id ? updated : item));
      setClipMessage('Trim dikembalikan ke durasi penuh.');
    } catch {
      setClipMessage('Trim gagal di-reset.');
    }
  };

  const removeCinematicClip = async (id) => {
    try {
      await deleteCinematicClip(id);
      setCinematicClips((current) => {
        const removed = current.find((item) => item.id === id);
        if (removed?.url) URL.revokeObjectURL(removed.url);
        return current.filter((item) => item.id !== id);
      });
      setClipMessage('Klip dihapus dari koleksi browser.');
    } catch {
      setClipMessage('Klip gagal dihapus.');
    }
  };

  const currentMood = moods.find((item) => item.id === mood) || moods[0];

  useEffect(() => {
    const desktop = window.lyricFlowDesktop;
    if (!desktop) return undefined;
    const activeLyric = activeIndex >= 0 ? lyrics[activeIndex]?.text : '';
    desktop.send('lyricflow:state', {
      title: trackTitle || (file?.name || '').replace(/\\.[^/.]+$/, ''),
      artist: trackArtist,
      lyric: activeLyric,
      currentTime,
      duration,
      playing,
      mood,
      playlists: playlists.map(({ id, name }) => ({ id, name })),
      activePlaylistId,
    });
  }, [activeIndex, lyrics, trackTitle, trackArtist, file, currentTime, duration, playing, mood, playlists, activePlaylistId]);

  useEffect(() => {
    const desktop = window.lyricFlowDesktop;
    if (!desktop) return undefined;
    return desktop.onCommand((command) => {
      if (command?.type === 'toggle-play') togglePlay();
      if (command?.type === 'next') skipToNextTrack();
      if (command?.type === 'previous') returnToPreviousTrack();
      if (command?.type === 'select-playlist') {
        const nextId = command.playlistId === 'all' || playlists.some((list) => list.id === command.playlistId) ? command.playlistId : 'all';
        setActivePlaylistId(nextId);
      }
    });
  }, [togglePlay, skipToNextTrack, returnToPreviousTrack, playlists]);

  return (
    <main className={`app-shell ${currentMood.className} ${isFullscreen ? 'fullscreen-mode' : ''}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Waves size={19} /></span><span>LYRIC<span className="brand-light">FLOW</span></span></a>
        <div className="topbar-center"><span className="live-dot" /> A SPACE TO FEEL THE MUSIC</div>
        <button className="icon-button top-action" onClick={() => window.lyricFlowDesktop?.send('lyricflow:command', { type: 'expand' })} aria-label="Open floating player" title="Open Floating Window"><AppWindow size={17} /></button><button className="icon-button top-action" onClick={openFullscreen} aria-label="Toggle fullscreen"><Maximize2 size={17} /></button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> MUSIC MEETS VISUAL STORYTELLING</div>
          <h1>Feel every <em>word.</em><br />See every <em>feeling.</em></h1>
          <p>Your music, brought to life through lyrics and cinematic worlds that move with the sound.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => fileRef.current?.click()}><FolderOpen size={17} /> Choose a song</button>
            <span className="format-note">AUDIO FILE · LOCAL PLAYBACK</span>
          </div>
          <input ref={fileRef} type="file" accept="audio/*" hidden onChange={loadFile} />
        </div>

      </section>

      <section className={`workspace ${visualMode === "press" ? "workspace-press-mode" : ""}`}>
        <div className="player-card">
          <div className="section-heading"><span><Disc3 size={16} /> THE LISTENING ROOM</span><span className="subtle-label">YOUR LOCAL MUSIC</span></div>
          <div className="track-info">
            <div className="cover-art"><div className="cover-orb" /><AudioLines size={29} /></div>
            <div className="track-copy"><span className="track-kicker">{file ? 'NOW PLAYING' : 'READY WHEN YOU ARE'}</span><h2>{file ? file.name.replace(/\.[^/.]+$/, '') : 'Choose your first song'}</h2><p>{file ? 'Local audio file · stays on this device' : 'Select an audio file to begin your journey'}</p></div>
          </div>
          <div className="timeline"><span>{formatTime(currentTime)}</span><input aria-label="Track progress" type="range" min="0" max={duration || 100} value={Math.min(currentTime, duration || 100)} onChange={seek} style={{ '--progress': `${duration ? (currentTime / duration) * 100 : 0}%` }} /><span>{formatTime(duration)}</span></div>
          <div className="transport">
            <button className="icon-button" onClick={returnToPreviousTrack} aria-label="Previous track" title="Previous track"><SkipBack size={19} /></button>
            <button className="play-button" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
            <button className="icon-button" onClick={skipToNextTrack} aria-label="Next track" title="Next track"><SkipForward size={19} /></button>
            <button className={`icon-button loop-control ${loopMode !== 'off' ? 'is-active' : ''}`} onClick={() => setLoopMode((mode) => mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off')} aria-label={`Loop ${loopMode}`} title={loopMode === 'off' ? 'Loop off' : loopMode === 'all' ? 'Loop queue' : 'Repeat current song'}>
              {loopMode === 'one' ? <Repeat1 size={17}/> : <Repeat size={17}/>}
            </button>
            <div className="volume-control"><Volume2 size={16} /><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></div>
          </div>
          <div className="queue-hint"><ListMusic size={13}/><span>QUEUE · {librarySongs.length} SONG{librarySongs.length === 1 ? '' : 'S'} IN MY LIBRARY</span><span className="queue-loop-label">{loopMode === 'off' ? 'LOOP OFF' : loopMode === 'all' ? 'LOOP QUEUE' : 'REPEAT ONE'}</span></div>
          <div className="player-footnote"><Headphones size={14} /> Audio is processed locally in your browser.</div>

          <audio ref={audioRef} src={fileUrl || undefined} />
          {visualMode === "mood" && (
            <>
                              <button className="lyrics-settings-toggle" type="button" onClick={() => setLyricsSettingsOpen((open) => !open)} aria-expanded={lyricsSettingsOpen}>
                      <span>♫</span> {lyricsSettingsOpen ? 'Tutup pengaturan lirik' : 'Pengaturan lirik'} <span className="lyrics-settings-chevron">{lyricsSettingsOpen ? '−' : '+'}</span>
                    </button>
                    {lyricsSettingsOpen && (
                      <div className="lyrics-settings-panel">
                        <div className="lyrics-settings-heading"><strong>LYRICS SETTINGS</strong><small>{lyricsSource}</small></div>
                        <div className="lyrics-settings-fields">
                          <label>Judul lagu<input type="text" value={trackTitle} onChange={(event) => setTrackTitle(event.target.value)} placeholder="Masukkan judul lagu" /></label>
                          <label>Artis<input type="text" value={trackArtist} onChange={(event) => setTrackArtist(event.target.value)} placeholder="Masukkan nama artis" /></label>
                        </div>
                        <div className="lyrics-settings-actions">
                          <button type="button" onClick={() => { if (!trackTitle.trim()) setLyricsStatus('Isi judul lagu terlebih dahulu.'); else { skipLyricsLookupRef.current = false; setLyricsRefresh((value) => value + 1); } }}>Cari lirik</button>
                          <button type="button" onClick={() => lrcRef.current?.click()}>Import .LRC</button>
                          <button type="button" onClick={saveCurrentSongToLibrary} disabled={!file}>{savedSongId ? 'Update Library' : 'Simpan ke Library'}</button>
                        </div>
                        <div className="lyric-sync-adjust">
                          <div><strong>SYNC ADJUSTMENT</strong><small>Geser timing lirik tanpa AI</small></div>
                          <div className="lyric-sync-controls">
                            <button type="button" onClick={() => setLyricOffset((value) => Math.max(-10, Number((value - 0.25).toFixed(2))))} disabled={!lyrics.length}>−0.25s</button>
                            <span>{lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(2)}s</span>
                            <button type="button" onClick={() => setLyricOffset((value) => Math.min(10, Number((value + 0.25).toFixed(2))))} disabled={!lyrics.length}>+0.25s</button>
                            <button type="button" onClick={() => setLyricOffset(0)} disabled={!lyricOffset}>Reset</button>
                          </div>
                        </div>
                        <p className="lyrics-settings-status">{lyricsLoading ? 'Sedang mencari lirik…' : lyricsStatus}</p>
                        <input ref={lrcRef} type="file" accept=".lrc,text/plain" hidden onChange={loadLyrics} />
                      </div>
          )}
            </>
          )}
        </div>
        <div className="mood-right-column">
          <div className="visual-mode-switch" role="tablist" aria-label="Visual lyric mode">
            <button type="button" role="tab" aria-selected={visualMode === 'mood'} className={visualMode === 'mood' ? 'is-active' : ''} onClick={() => setVisualMode('mood')}>CINEMATIC MOODS</button>
            <button type="button" role="tab" aria-selected={visualMode === 'press'} className={visualMode === 'press' ? 'is-active' : ''} onClick={() => setVisualMode('press')}>PRESS · LYRIC ARCHIVE</button>
          </div>
          {visualMode === 'press' ? (
            <PressMode standalone lyricIndex={activeIndex} lyric={activeIndex >= 0 ? lyrics[activeIndex]?.text || '' : ''} contextLines={activeIndex >= 0 ? lyrics.slice(Math.max(0, activeIndex - 2), Math.min(lyrics.length, activeIndex + 3)).map((line) => line.text) : []} trackTitle={trackTitle || (file?.name || '').replace(/\\.[^/.]+$/, '')} trackArtist={trackArtist} mood={mood} />
          ) : (
          <div className={`romantic-panel mood-lyrics-panel mood-lyrics-${mood}`}>

            {cinematicScene && mood !== 'sad' && mood !== 'romantic' ? <div className="cinematic-frame-stage"><video ref={cinematicVideoRef} className="cinematic-frame-video" src={cinematicScene.clip.url} muted playsInline preload="auto" aria-label={`${currentMood.label} cinematic scene`} /></div> : (
            mood === 'romantic' ? (
              <div className={`romantic-chat ${romanticBackgroundClip ? 'has-cinematic-bg' : ''}`} data-scene={romanticScene}>
                {romanticBackgroundClip && <>
                  <video key={romanticBackgroundClip.id} className="romantic-chat-video" src={romanticBackgroundClip.url} muted playsInline autoPlay loop preload="auto" aria-hidden="true" />
                  <div className="romantic-chat-video-shade" />
                </>}
                <div className="romantic-chat-top"><span className="chat-avatar">♡</span><div><strong>{trackTitle || 'our little story'}</strong><small>{trackArtist || 'now playing'}</small></div><span className="chat-live">LIVE</span></div>
                <div className="romantic-chat-messages">
                  {activeIndex >= 0 ? lyrics.slice(Math.max(0, activeIndex - 3), activeIndex + 1).map((line, index) => {
                    const absoluteIndex = Math.max(0, activeIndex - 3) + index;
                    const isCurrent = absoluteIndex === activeIndex;
                    const words = line.text.split(/\\s+/);
                    const highlightStart = Math.max(0, Math.floor(words.length * 0.38));
                    const highlightEnd = Math.min(words.length, highlightStart + Math.max(1, Math.ceil(words.length * 0.32)));
                    return <div key={line.time + '-' + absoluteIndex} className={`romantic-chat-row ${absoluteIndex % 2 ? 'chat-right' : 'chat-left'} ${isCurrent ? 'chat-current' : 'chat-previous'}`}>
                      <span className="romantic-chat-bubble">{isCurrent ? words.map((word, wordIndex) => <React.Fragment key={wordIndex}><span className={wordIndex >= highlightStart && wordIndex < highlightEnd ? 'romantic-highlight-word' : ''}>{word}</span>{wordIndex < words.length - 1 ? ' ' : ''}</React.Fragment>) : line.text}</span>
                      {isCurrent && <small className="chat-seen">just now · ♪</small>}
                    </div>;
                  }) : <div className="romantic-chat-empty">The conversation begins with the music…</div>}
                </div>
                {activeIndex >= 0 && activeIndex % 7 === 3 && (
                  <div key={activeIndex} className="romantic-letter-moment">
                    <span>✦ A LITTLE LOVE LETTER</span>
                    <p>{lyrics[activeIndex].text}</p>
                  </div>
                )}
                <div className="romantic-scene-picker" aria-label="Choose romantic scene">
                  <span>SCENE</span>
                  {['auto', 'rainy', 'sunset', 'midnight', 'dreamy'].map((scene) => (
                    <button type="button" key={scene} className={romanticScene === scene ? 'is-active' : ''} onClick={() => setRomanticScene(scene)}>{({ auto: 'Auto', rainy: 'Rain', sunset: 'Sunset', midnight: 'City', dreamy: 'Dreamy' })[scene]}</button>
                  ))}
                </div>
                <div className="romantic-chat-compose"><span>♡</span><span>every lyric feels like a message</span><span>♪</span></div>
              </div>
            ) : mood === 'sad' ? (
              <div className={`romantic-chat sad-room-chat ${sadBackgroundClip ? 'has-cinematic-bg' : ''}`} data-scene={sadTone}>
                {sadBackgroundClip && <>
                  <video key={sadBackgroundClip.id} className="romantic-chat-video sad-room-chat-video" src={sadBackgroundClip.url} muted playsInline autoPlay loop preload="auto" aria-hidden="true" />
                  <div className="romantic-chat-video-shade sad-room-chat-video-shade" />
                </>}
                {sadPopupMessage && (
                  <div key={sadPopupMessage} className={'sad-surprise-popup ' + (sadPopupSource === 'lyric' ? 'is-lyric-popup' : '')} role="status" aria-live="polite">
                    <span className="sad-surprise-icon">{sadPopupSource === 'lyric' ? '♪' : '♡'}</span>
                    <div><small>{sadPopupSource === 'lyric' ? 'A LINE FROM THIS SONG' : 'AN UNSENT THOUGHT'}</small><p>{sadPopupMessage}</p></div>
                    <span className="sad-surprise-status">{sadPopupSource === 'lyric' ? 'from the lyrics' : 'not sent · just felt'}</span>
                  </div>
                )}
                <div className="romantic-chat-top sad-room-chat-top">
                  <span className="chat-avatar">♡</span>
                  <div><strong>THE UNSENT ROOM</strong><small>{trackTitle ? `${trackTitle} · ${trackArtist || 'unsent-message.log'}` : 'unsent-message.log'}</small></div>
                  <span className="chat-live">DRAFT · NOT SENT</span>
                </div>
                <div className="romantic-chat-messages sad-room-chat-messages">
                  {activeIndex >= 0 ? lyrics.slice(Math.max(0, activeIndex - 4), activeIndex + 1).map((line, index) => {
                    const absoluteIndex = Math.max(0, activeIndex - 4) + index;
                    const isCurrent = absoluteIndex === activeIndex;
                    const isIncoming = absoluteIndex > 0 && absoluteIndex % 5 === 0;
                    const emotionalSentence = /(i miss you|i still love you|i'm sorry|i am sorry|i can't forget|i cannot forget|you never came|you left|goodbye|wish you were here|without you|never coming back|aku rindu|aku masih sayang|maafkan aku|aku minta maaf|tak bisa lupa|tidak bisa lupa|kau pergi|kamu pergi|selamat tinggal|tanpamu|tanpa kamu|andai kau|andai kamu|tak akan kembali|tidak akan kembali|pura-pura kuat|aku lelah|terlalu sakit)/i.test(line.text);
                    const lyricText = line.text.toLowerCase();
                    const codeSnippets = [
                      { title: 'unsent-feelings.js', lines: ['if (memory === "you") {', '  feelings = "still_here";', '  message.sent = false;', '}'] },
                      { title: 'midnight-thoughts.js', lines: ['while (night.isQuiet) {', '  thoughts.replay("us");', '  sleep = " postponed ";', '}'] },
                      { title: 'heart-status.js', lines: ['const heart = getStatus();', 'heart.value = "missing_you";', 'heart.recovered = false;'] },
                      { title: 'goodbye.exe', lines: ['try {', '  forget("your_voice");', '} catch (memory) {', '  keep(missing_you);', '}'] },
                      { title: 'apology.txt', lines: ['// things I should have said', 'message = "I am sorry";', 'message.delivered = false;'] },
                      { title: 'distance.py', lines: ['if distance > 0:', '    longing += 1', '    hope = "maybe someday"'] },
                      { title: 'memory.cache', lines: ['CACHE["your_laugh"] = "永久";', 'cache.clear("everything");', '// except the memories'] },
                      { title: 'moving-on.js', lines: ['const tomorrow = new Day();', 'try { let go("us"); }', 'catch { breathe(); }'] }
                    ];
                    const codeIndex = /sorry|maaf/i.test(lyricText) ? 4
                      : /goodbye|selamat tinggal|pergi|left|leave/i.test(lyricText) ? 3
                      : /miss|rindu|missing/i.test(lyricText) ? 2
                      : /forget|lupa|memory|kenangan/i.test(lyricText) ? 6
                      : /night|malam|midnight|sunyi/i.test(lyricText) ? 1
                      : /distance|jauh|tanpa|without/i.test(lyricText) ? 5
                      : /move on|ikhlas|relakan|lupakan/i.test(lyricText) ? 7
                      : Math.abs(absoluteIndex) % codeSnippets.length;
                    const activeCode = codeSnippets[codeIndex];
                    return (
                      <div key={line.time + '-' + absoluteIndex} className={`romantic-chat-row sad-room-chat-row ${isIncoming ? 'chat-left' : 'chat-right'} ${isCurrent ? 'chat-current' : 'chat-previous'} ${emotionalSentence ? 'sad-emotional-sentence' : ''}`}>
                        <span className="romantic-chat-bubble sad-room-chat-bubble">{line.text}</span>
                        {emotionalSentence && isCurrent && (
                          <div className="sad-code-popup" aria-label="Lyric emotion code">
                            <div className="sad-code-popup-head"><span className="sad-code-dots">● ● ●</span><span>{activeCode.title}</span><span>LIVE</span></div>
                            <pre>{activeCode.lines.map((codeLine, codeLineIndex) => <span className="sad-code-line" key={codeLineIndex}>{codeLine}</span>)}</pre>
                          </div>
                        )}
                        <small className="sad-message-meta">{formatTime(Math.max(0, line.time + lyricOffset))}{!isIncoming ? ' · ✓✓' : ''}{isCurrent ? ' · now' : ''}</small>
                      </div>
                    );
                  }) : <div className="romantic-chat-empty sad-room-chat-empty">The conversation begins with the music…</div>}
                </div>
                <div className="romantic-scene-picker sad-room-scene-picker" aria-label="Choose sad scene">
                  <span>TONE</span>
                  {['auto', 'rainy', 'sunset', 'midnight', 'dreamy'].map((scene) => (
                    <button type="button" key={scene} className={sadTone === scene ? 'is-active' : ''} onClick={() => setSadTone(scene)}>{({ auto: 'Auto', rainy: 'Rain', sunset: 'Dusk', midnight: 'Night', dreamy: 'Haze' })[scene]}</button>
                  ))}
                </div>
                <div className="romantic-chat-compose sad-room-chat-compose"><span>♡</span><span>some messages are never sent</span><span>unsent-message.log</span></div>
              </div>
            ) : mood === 'hiphop' ? (
              <div className="hiphop-stage" style={{ '--audio-level': audioLevel }}>
                <div className="hiphop-beat-glow" />
                <div className="hiphop-beat-bars" aria-hidden="true">{Array.from({ length: 32 }, (_, index) => <i key={index} style={{ '--bar-index': index }} />)}</div>
                <span className="hiphop-kicker">NOW SPITTING · {formatTime(currentTime)} <b>● LIVE</b></span>
                <div className="hiphop-echo hiphop-echo-top">{activeIndex > 0 ? lyrics[activeIndex - 1].text : (lyrics[0]?.text || '')}</div>
                <div key={activeIndex} className={`hiphop-lyric-line hiphop-layout-${Math.abs(activeIndex) % 5} hiphop-punch-${Math.abs(activeIndex) % 4} hiphop-style-${Math.abs(activeIndex) % 5}`}>
                  {activeIndex >= 0 ? lyrics[activeIndex].text.split(/\s+/).map((word, wordIndex) => (
                    <span key={wordIndex} className={`hiphop-word hiphop-word-${(wordIndex + Math.abs(activeIndex)) % 4}`} style={{ '--word-delay': `${wordIndex * 0.075}s` }}>{word}</span>
                  )) : <span className="hiphop-waiting">LET THE BEAT SPEAK</span>}
                </div>
                <div className="hiphop-echo hiphop-echo-bottom">{activeIndex >= 0 && activeIndex < lyrics.length - 1 ? lyrics[activeIndex + 1].text : 'FEEL THE RHYTHM'}</div>
                <span className="hiphop-progress">{activeIndex >= 0 ? String(activeIndex + 1).padStart(2, '0') : '00'} / {String(lyrics.length).padStart(2, '0')}</span>
              </div>
            ) : (
              <div className={`mood-lyric-display mood-lyric-display-${mood}`}>
                <span className="mood-lyric-kicker">{mood === 'nostalgic' ? 'A MEMORY FROM THE PAST' : 'A NEW BEGINNING'}</span>
                <div className="mood-lyric-lines">
                  {activeIndex >= 0 ? lyrics.slice(Math.max(0, activeIndex - 2), activeIndex + 1).map((line, index, rows) => (
                    <p key={line.time} className={index === rows.length - 1 ? 'is-active' : 'is-previous'}>{line.text}</p>
                  )) : <p className="mood-lyric-empty">The story begins with the music…</p>}
                </div>
                <span className="mood-lyric-foot">{mood === 'nostalgic' ? 'some moments stay forever' : 'let the light find its way'}</span>
              </div>
            )
          )}
          </div>
          )}
          {visualMode === "press" && (
            <>
                    <button className="lyrics-settings-toggle" type="button" onClick={() => setLyricsSettingsOpen((open) => !open)} aria-expanded={lyricsSettingsOpen}>
            <span>♫</span> {lyricsSettingsOpen ? 'Tutup pengaturan lirik' : 'Pengaturan lirik'} <span className="lyrics-settings-chevron">{lyricsSettingsOpen ? '−' : '+'}</span>
          </button>
          {lyricsSettingsOpen && (
            <div className="lyrics-settings-panel">
              <div className="lyrics-settings-heading"><strong>LYRICS SETTINGS</strong><small>{lyricsSource}</small></div>
              <div className="lyrics-settings-fields">
                <label>Judul lagu<input type="text" value={trackTitle} onChange={(event) => setTrackTitle(event.target.value)} placeholder="Masukkan judul lagu" /></label>
                <label>Artis<input type="text" value={trackArtist} onChange={(event) => setTrackArtist(event.target.value)} placeholder="Masukkan nama artis" /></label>
              </div>
              <div className="lyrics-settings-actions">
                <button type="button" onClick={() => { if (!trackTitle.trim()) setLyricsStatus('Isi judul lagu terlebih dahulu.'); else { skipLyricsLookupRef.current = false; setLyricsRefresh((value) => value + 1); } }}>Cari lirik</button>
                <button type="button" onClick={() => lrcRef.current?.click()}>Import .LRC</button>
                <button type="button" onClick={saveCurrentSongToLibrary} disabled={!file}>{savedSongId ? 'Update Library' : 'Simpan ke Library'}</button>
              </div>
              <div className="lyric-sync-adjust">
                <div><strong>SYNC ADJUSTMENT</strong><small>Geser timing lirik tanpa AI</small></div>
                <div className="lyric-sync-controls">
                  <button type="button" onClick={() => setLyricOffset((value) => Math.max(-10, Number((value - 0.25).toFixed(2))))} disabled={!lyrics.length}>−0.25s</button>
                  <span>{lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(2)}s</span>
                  <button type="button" onClick={() => setLyricOffset((value) => Math.min(10, Number((value + 0.25).toFixed(2))))} disabled={!lyrics.length}>+0.25s</button>
                  <button type="button" onClick={() => setLyricOffset(0)} disabled={!lyricOffset}>Reset</button>
                </div>
              </div>
              <p className="lyrics-settings-status">{lyricsLoading ? 'Sedang mencari lirik…' : lyricsStatus}</p>
              <input ref={lrcRef} type="file" accept=".lrc,text/plain" hidden onChange={loadLyrics} />
            </div>
          )}
            </>
          )}
        </div>


        <div className="music-library-panel">
            <div className="music-library-heading">
              <div><span className="library-kicker">YOUR SAVED MUSIC</span><strong><Disc3 size={15} /> My Library</strong></div>
              <button type="button" onClick={() => fileRef.current?.click()}><FolderOpen size={13} /> Add song</button>
            </div>
            <div className="playlist-create-row"><input value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') createPlaylist(); }} placeholder="Nama playlist baru…" aria-label="Nama playlist baru"/><button type="button" onClick={createPlaylist}>+ Buat playlist</button></div>
            <div className="playlist-tabs"><button type="button" className={activePlaylistId === 'all' ? 'is-active' : ''} onClick={() => setActivePlaylistId('all')}>All songs</button>{playlists.map((list) => <button type="button" className={activePlaylistId === list.id ? 'is-active' : ''} key={list.id} onClick={() => setActivePlaylistId(list.id)}>{list.name} · {list.songIds?.length || 0}<span onClick={(event) => { event.stopPropagation(); deletePlaylist(list.id); }}> ×</span></button>)}</div>
            {libraryLoading ? <p className="music-library-empty">Memuat koleksi lagu…</p> : visiblePlaylistSongs.length === 0 ? (
              <p className="music-library-empty">Belum ada lagu tersimpan. Tambahkan lagu, cocokkan liriknya, lalu tekan “Simpan ke Library”.</p>
            ) : (
              <div className="music-library-list">
                {visiblePlaylistSongs.map((song) => <div className={`music-library-item ${savedSongId === song.id ? 'is-current' : ''}`} key={song.id}>
                  <button type="button" className="music-library-play" onClick={() => playLibrarySong(song)} aria-label={`Play ${song.title}`}><Play size={13} fill="currentColor" /></button>
                  <button type="button" className="music-library-track" onClick={() => playLibrarySong(song)}><strong>{song.title}</strong><small>{song.artist || 'Unknown artist'} · {song.lyrics?.length || 0} lyric lines</small></button>
                  {activePlaylistId !== 'all' && <button type="button" className="music-library-remove" onClick={() => removeSongFromPlaylist(activePlaylistId, song.id)} aria-label={`Remove ${song.title} from playlist`}>×</button>}
                  {activePlaylistId === 'all' && playlists.length > 0 && <select className="playlist-add-select" aria-label={`Add ${song.title} to playlist`} value="" onChange={(event) => { if (event.target.value) addSongToPlaylist(event.target.value, song.id); }}><option value="">+ Playlist</option>{playlists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}</select>}
                  <button type="button" className="music-library-remove" onClick={() => removeLibrarySong(song.id)} aria-label={`Remove ${song.title}`}>×</button>
                </div>)}
              </div>
            )}
            {libraryMessage && <p className="music-library-status" role="status">{libraryMessage}</p>}
          </div>

      </section>

      {message && <p className="status-message" role="status">{message}</p>}

      <section className="mood-section">
        <div className="mood-heading"><div><div className="eyebrow"><Sparkles size={13} /> CINEMATIC MODE</div><h2>Choose the <em>story mood.</em></h2></div><p>Build a reusable library of MP4 scenes. Assign each clip a mood so it can be selected for the right atmosphere.</p></div>
        <div className="mood-grid">
          {moods.map((item) => <button key={item.id} className={`mood-tile ${item.className} ${mood === item.id ? 'selected' : ''}`} onClick={() => { setMood(item.id); setManualMood(true); }}><span className="mood-swatch" /><span><strong>{item.label}</strong><small>{item.note}</small></span><span className="mood-check">{mood === item.id ? '✓' : '+'}</span></button>)}
        </div>
        {manualMood && <p className="mood-feedback">Atmosphere set to <strong>{currentMood.label}</strong>. Automatic mood interpretation is a later feature.</p>}

        <div className="cinematic-library">
          <div className="cinematic-library-head">
            <div><span className="library-kicker">YOUR VIDEO COLLECTION</span><h3>Cinematic clip library</h3><p>Upload MP4 scenes and group them by mood. Your collection stays in this browser on this device.</p></div>
            <button className="secondary-button" onClick={() => cinematicInputRef.current?.click()}><FolderOpen size={14} /> Add MP4 clips</button>
            <input ref={cinematicInputRef} type="file" accept="video/mp4,.mp4" multiple hidden onChange={addCinematicClips} />
          </div>
          {clipMessage && <p className="clip-status" role="status">{clipMessage}</p>}
          {clipsLoading ? <p className="clip-empty">Loading your saved clips…</p> : cinematicClips.length === 0 ? (
            <div className="clip-empty"><FilmIcon /><strong>No cinematic clips yet</strong><span>Add a few MP4 videos to start building your scene library.</span></div>
          ) : (
            <div className="clip-grid">
              {cinematicClips.map((clip) => <article className="clip-card" key={clip.id}>
                <video src={clip.url} id={`trim-preview-${clip.id}`} controls preload="metadata" />
                <div className="clip-card-info"><strong title={clip.name}>{clip.name}</strong>
                  <div className="clip-trim-controls">
                    <button type="button" className="trim-reset" onClick={() => openTrimEditor(clip)}>✂ Potong klip</button>
                  </div>
                  {trimEditor?.id === clip.id && <div className="trim-editor">
                    <video src={clip.url} controls preload="metadata" onLoadedMetadata={(event) => { const d = event.currentTarget.duration || 0; setTrimDuration(d); setTrimEnd(d); }} onTimeUpdate={(event) => { if (event.currentTarget.currentTime < trimStart || event.currentTarget.currentTime > trimEnd) event.currentTarget.currentTime = trimStart; }} />
                    <div className="trim-editor-title">PILIH BAGIAN VIDEO</div>
                    <label>Awal potongan: {trimStart.toFixed(1)} detik<input type="range" min="0" max={Math.max(0, Math.min(trimDuration || 0, trimEnd - 0.1))} step="0.1" value={Math.min(trimStart, trimDuration || 0)} onChange={(event) => { const value = Number(event.target.value); setTrimStart(value); const preview = document.getElementById(`trim-preview-${clip.id}`); if (preview) preview.currentTime = value; }} /></label>
                    <label>Akhir potongan: {trimEnd.toFixed(1)} detik<input type="range" min={Math.min(trimDuration || 0, trimStart + 0.1)} max={trimDuration || 1} step="0.1" value={Math.min(trimEnd, trimDuration || 0)} onChange={(event) => setTrimEnd(Number(event.target.value))} /></label>
                    <p className="trim-range-hint">Geser Awal ke bagian tengah video, lalu geser Akhir ke bagian yang ingin diambil. Bagian sebelum dan sesudah rentang ini tidak ikut disimpan.</p>
                    <p>Durasi hasil: {Math.max(0, trimEnd - trimStart).toFixed(1)} detik</p>
                    <div className="trim-editor-actions"><button type="button" onClick={() => setTrimEditor(null)} disabled={trimBusy}>Batal</button><button type="button" onClick={saveTrimmedClip} disabled={trimBusy || trimEnd <= trimStart}>{trimBusy ? 'Memproses…' : 'Simpan & Ganti Klip'}</button></div>
                  </div>}
                  <div className="clip-card-actions">
                  <select aria-label={`Mood for ${clip.name}`} value={clip.mood} onChange={(event) => changeClipMood(clip.id, event.target.value)}>
                    {moods.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                  <select aria-label={`Song assignment for ${clip.name}`} value={clip.songId || ''} onChange={(event) => changeClipAssignment(clip.id, event.target.value)}>
                    <option value="">Bebas · semua lagu di mood ini</option>
                    {librarySongs.map((song) => <option key={song.id} value={song.id}>Khusus: {song.title}</option>)}
                  </select>
                  <button type="button" onClick={() => removeCinematicClip(clip.id)} aria-label={`Remove ${clip.name}`}>Remove</button>
                </div></div>
              </article>)}
            </div>
          )}
          <p className="library-note">MP4 files are stored locally in your browser (IndexedDB), not uploaded to a server. Smart random scene playback uses long timestamp gaps (10 seconds or more). Clips are muted; mood-wide clips can play on any song, while assigned clips only play on their selected song.</p>
        </div>
      </section>

      <section className="app-update-panel" aria-label="App updates">
        <div className="app-update-copy">
          <span className="library-kicker">APPLICATION</span>
          <h3>App Updates</h3>
          <p>Versi aplikasi dan pembaruan otomatis LYRIC-FLOW.</p>
          <div className="app-version-row"><span>Installed <strong>v{appVersion}</strong></span><span>Latest <strong>{latestAppVersion ? `v${latestAppVersion}` : updateStatus.status === 'current' ? `v${appVersion}` : '—'}</strong></span></div>
        </div>
        <div className="app-update-action">
          <p className="app-update-status" role="status">{updateStatus.status === 'checking' ? 'Memeriksa pembaruan…' : updateStatus.status === 'available' ? `Versi ${updateStatus.version} tersedia. Mengunduh otomatis…` : updateStatus.status === 'downloading' ? `Mengunduh pembaruan · ${updateStatus.percent || 0}%` : updateStatus.status === 'downloaded' ? `Versi ${updateStatus.version} siap dipasang.` : updateStatus.status === 'current' ? 'Aplikasi sudah menggunakan versi terbaru.' : updateStatus.status === 'error' ? `Gagal memeriksa: ${updateStatus.message || 'coba lagi.'}` : updateStatus.status === 'browser' ? 'Pembaruan tersedia di aplikasi desktop.' : 'Menunggu status pembaruan…'}</p>
          {updateStatus.status === 'downloading' && <div className="app-update-progress"><span style={{ width: `${Math.max(0, Math.min(100, updateStatus.percent || 0))}%` }} /></div>}
          <div className="app-update-buttons"><button type="button" onClick={checkAppUpdates} disabled={updateBusy || updateStatus.status === 'checking'}> {updateBusy || updateStatus.status === 'checking' ? 'Checking…' : 'Check for updates'}</button>{updateStatus.status === 'downloaded' && <button type="button" className="app-update-install" onClick={() => window.lyricFlowDesktop?.installUpdate?.()}>Restart & Install</button>}</div>
        </div>
      </section>

      <footer className="footer"><a className="brand" href="#"><span className="brand-mark"><Waves size={16} /></span><span>LYRIC<span className="brand-light">FLOW</span></span></a><span>MADE TO FEEL, NOT JUST HEAR.</span><span>EARLY ACCESS · {appVersion}</span></footer>
    </main>
  );
}