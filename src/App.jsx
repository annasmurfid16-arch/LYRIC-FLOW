import React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Disc3, FileText, FolderOpen, Headphones, Maximize2, Mic2, Pause, Play, SkipBack, SkipForward, Sparkles, Volume2, Waves } from 'lucide-react';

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
  { id: 'dreamy', label: 'Dreamy', note: 'Floating through memories', className: 'mood-dreamy' },
  { id: 'melancholy', label: 'Melancholic', note: 'A quiet night in the rain', className: 'mood-melancholy' },
  { id: 'romantic', label: 'Romantic', note: 'Golden hour, endless warmth', className: 'mood-romantic' },
  { id: 'electric', label: 'Electric', note: 'Move with every heartbeat', className: 'mood-electric' },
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

export default function App() {
  const audioRef = useRef(null);
  const fileRef = useRef(null);
  const lrcRef = useRef(null);
  const lyricsBoxRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationRef = useRef(null);
  const transcriberRef = useRef(null);
  const transcriptionWorkerRef = useRef(null);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [lyrics, setLyrics] = useState(demoLyrics);
  const [lyricsSource, setLyricsSource] = useState('Illustrative demo');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [mood, setMood] = useState('dreamy');
  const [manualMood, setManualMood] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0.12);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [message, setMessage] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackArtist, setTrackArtist] = useState('');
  const [lyricsStatus, setLyricsStatus] = useState('Choose a song to search for synced lyrics.');
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioDraft, setStudioDraft] = useState('');
  const [studioLines, setStudioLines] = useState([]);
  const [transcribing, setTranscribing] = useState(false);
  const [transcriptionStatus, setTranscriptionStatus] = useState('');

  const activeIndex = useMemo(() => {
    let index = -1;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (currentTime >= lyrics[i].time) index = i;
    }
    return index;
  }, [currentTime, lyrics]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onSeeked = () => setCurrentTime(audio.currentTime || 0);
    const onDuration = () => setDuration(audio.duration || 0);
    const onEnded = () => setPlaying(false);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('loadedmetadata', onDuration);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('loadedmetadata', onDuration);
      audio.removeEventListener('ended', onEnded);
    };
  }, [fileUrl]);

  useEffect(() => {
    if (!fileUrl) return undefined;
    return () => URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  useEffect(() => {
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
  }, [fileUrl, duration, trackTitle, trackArtist]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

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
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith('audio/')) {
      setMessage('Please choose a valid audio file.');
      return;
    }
    if (fileUrl) URL.revokeObjectURL(fileUrl);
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
    setLyricsSource('Illustrative demo');
    setLyricsStatus('Reading audio duration before searching…');
    setFileUrl(URL.createObjectURL(selected));
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    setMessage('');
    event.target.value = '';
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
        setLyricsSource(selected.name);
        setMessage(parsed.length + ' timed lyric lines loaded.');
      }
    } catch {
      setMessage('Could not read that lyrics file.');
    }
    event.target.value = '';
  };

  const transcribeAudio = async () => {
    if (!file) { setMessage('Pilih file audio terlebih dahulu.'); return; }
    if (transcribing) return;
    setTranscribing(true);
    setTranscriptionStatus('Menyiapkan audio…');
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Browser tidak mendukung pemrosesan audio.');
      const context = new AudioContextClass();
      let samples;
      try {
        const decoded = await context.decodeAudioData(await file.arrayBuffer());
        const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
        const source = offline.createBufferSource();
        source.buffer = decoded; source.connect(offline.destination); source.start(0);
        const audioBuffer = await offline.startRendering();
        samples = audioBuffer.getChannelData(0);
      } finally { await context.close(); }
      setTranscriptionStatus('AI berjalan di proses terpisah agar halaman tetap responsif…');
      const worker = new Worker(new URL('./transcribe.worker.js', import.meta.url), { type: 'module' });
      transcriptionWorkerRef.current = worker;
      const result = await new Promise((resolve, reject) => {
        worker.onmessage = (event) => {
          const data = event.data || {};
          if (data.type === 'progress') setTranscriptionStatus(data.message);
          if (data.type === 'done') resolve(data.result);
          if (data.type === 'error') reject(new Error(data.message));
        };
        worker.onerror = (event) => reject(new Error(event.message || 'Worker AI gagal dijalankan.'));
        worker.postMessage({ audio: samples }, [samples.buffer]);
      });
      worker.terminate(); transcriptionWorkerRef.current = null;
      const chunks = Array.isArray(result?.chunks) ? result.chunks : [];
      const words = chunks.map((chunk) => ({ text: String(chunk.text || '').trim(), time: Array.isArray(chunk.timestamp) && Number.isFinite(chunk.timestamp[0]) ? chunk.timestamp[0] : null })).filter((item) => item.text);
      const lines = []; let current = [];
      for (const word of words) {
        current.push(word);
        if (current.length >= 7 || /[.!?,;:]$/.test(word.text)) {
          lines.push({ text: current.map((item) => item.text).join(' ').trim(), time: current.find((item) => Number.isFinite(item.time))?.time ?? null }); current = [];
        }
      }
      if (current.length) lines.push({ text: current.map((item) => item.text).join(' ').trim(), time: current.find((item) => Number.isFinite(item.time))?.time ?? null });
      if (!lines.length && result?.text?.trim()) result.text.trim().split(/(?<=[.!?])\\s+/).filter(Boolean).forEach((text) => lines.push({ text: text.trim(), time: null }));
      if (!lines.length) throw new Error('AI belum berhasil mengenali lirik dari audio ini.');
      setStudioLines(lines); setStudioDraft(lines.map((line) => line.text).join('\\n'));
      setTranscriptionStatus('Selesai · ' + lines.length + ' baris terdeteksi. Periksa dan koreksi hasilnya.');
      setMessage('Transkripsi selesai. Periksa kembali lirik dan timestamp-nya.');
    } catch (error) {
      if (transcriptionWorkerRef.current) transcriptionWorkerRef.current.terminate();
      transcriptionWorkerRef.current = null;
      setTranscriptionStatus('Transkripsi gagal. ' + (error?.message || 'Coba lagi.'));
      setMessage('Transkripsi gagal. Halaman tetap bisa digunakan untuk mengedit lirik manual.');
    } finally { setTranscribing(false); }
  };

  const prepareStudioLines = () => {
    const lines = studioDraft.split(/\r?\n/).map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!lines.length) { setMessage('Masukkan lirik terlebih dahulu, satu baris untuk setiap bagian.'); return; }
    setStudioLines(lines.map((text) => ({ text, time: null })));
    setMessage(lines.length + ' baris lirik siap disinkronkan.');
  };

  const syncStudioLine = (index) => {
    const audio = audioRef.current;
    if (!audio || !fileUrl) { setMessage('Pilih audio terlebih dahulu.'); return; }
    setStudioLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, time: audio.currentTime } : line));
  };

  const applyStudioLyrics = () => {
    const timed = studioLines.filter((line) => Number.isFinite(line.time)).sort((a, b) => a.time - b.time);
    if (!timed.length) { setMessage('Sinkronkan minimal satu baris terlebih dahulu.'); return; }
    setLyrics(timed); setLyricsSource('My own lyrics'); setLyricsStatus(timed.length + ' custom lyric lines loaded');
    setStudioOpen(false); setMessage(timed.length + ' baris lirik berhasil dimasukkan ke LIVE LYRICS.');
  };

  const exportStudioLrc = () => {
    const timed = studioLines.filter((line) => Number.isFinite(line.time)).sort((a, b) => a.time - b.time);
    if (!timed.length) { setMessage('Belum ada timestamp untuk diekspor.'); return; }
    const content = timed.map((line) => {
      const minutes = Math.floor(line.time / 60).toString().padStart(2, '0');
      const seconds = (line.time % 60).toFixed(2).padStart(5, '0');
      return '[' + minutes + ':' + seconds + ']' + line.text;
    }).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = (trackTitle || 'custom-lyrics') + '.lrc'; anchor.click(); URL.revokeObjectURL(url);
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

  const currentMood = moods.find((item) => item.id === mood) || moods[0];

  return (
    <main className={`app-shell ${currentMood.className} ${isFullscreen ? 'fullscreen-mode' : ''}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Waves size={19} /></span><span>LYRIC<span className="brand-light">FLOW</span></span></a>
        <div className="topbar-center"><span className="live-dot" /> A SPACE TO FEEL THE MUSIC</div>
        <button className="icon-button top-action" onClick={openFullscreen} aria-label="Toggle fullscreen"><Maximize2 size={17} /></button>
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

        <div className="visual-stage" aria-label="Audio-reactive mood visual">
          <div className="visual-grain" />
          <div className="orb orb-back" />
          <div className="orb orb-main" style={{ transform: `translate(-50%, -50%) scale(${1 + audioLevel * 0.28})` }} />
          <div className="orb-lyric" aria-live="polite">{activeIndex >= 0 ? lyrics[activeIndex].text : playing ? '♪' : 'Choose a song'}</div>
          {activeIndex >= 0 && mood === 'melancholy' && (
            <div key={activeIndex} className="lyric-code-editor" aria-live="polite">
              <div className="code-window-top">
                <span className="code-window-dots"><i /><i /><i /></span>
                <span>unsent-feelings.js</span>
                <span className="code-window-live">LIVE</span>
              </div>
              <div className="code-window-body">
                <div><span className="code-ln">01</span><span className="code-muted">const</span> <span className="code-variable">feeling</span> = <span className="code-string">"</span></div>
                <div className="code-lyric-line"><span className="code-ln">02</span><span className="code-string">"{lyrics[activeIndex].text.split(' ').map((word, index, words) => <span key={index} className="code-word" style={{ '--word-delay': `${index * 0.16}s` }}>{word}{index < words.length - 1 ? ' ' : ''}</span>)}"</span><span className="code-cursor" /></div>
                <div><span className="code-ln">03</span><span className="code-muted">return</span> <span className="code-function">remember()</span><span className="code-muted">;</span></div>
              </div>
              <div className="code-window-footer"><span>● compiling memories</span><span>line {String(activeIndex + 1).padStart(2, '0')} / {String(lyrics.length).padStart(2, '0')}</span></div>
            </div>
          )}
          {activeIndex >= 0 && mood !== 'melancholy' && activeIndex % 4 !== 0 && (
            <div
              key={activeIndex}
              className={`lyric-edit-overlay edit-style-${activeIndex % 4}`}
              style={{ '--lyric-duration': `${Math.max(1.5, (lyrics[activeIndex + 1]?.time ?? duration) - lyrics[activeIndex].time)}s` }}
            >
              <span className="edit-kicker">LYRIC MOMENT</span>
              <strong>{lyrics[activeIndex].text}</strong>
            </div>
          )}
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="visual-star star-one">✦</div><div className="visual-star star-two">✧</div><div className="visual-star star-three">·</div>
          <div className="visual-caption"><span>NOW FEELING</span><strong>{currentMood.label}</strong><small>{currentMood.note}</small></div>
          <div className="sound-bars">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ '--bar': `${(0.12 + ((Math.sin(i * 2.3) + 1) / 2) * audioLevel) * 100}%`, '--delay': `${i * -0.035}s` }} />)}</div>
        </div>
      </section>

      <section className="workspace">
        <div className="player-card">
          <div className="section-heading"><span><Disc3 size={16} /> THE LISTENING ROOM</span><span className="subtle-label">YOUR LOCAL MUSIC</span></div>
          <div className="track-info">
            <div className="cover-art"><div className="cover-orb" /><AudioLines size={29} /></div>
            <div className="track-copy"><span className="track-kicker">{file ? 'NOW PLAYING' : 'READY WHEN YOU ARE'}</span><h2>{file ? file.name.replace(/\.[^/.]+$/, '') : 'Choose your first song'}</h2><p>{file ? 'Local audio file · stays on this device' : 'Select an audio file to begin your journey'}</p></div>
          </div>
          <div className="timeline"><span>{formatTime(currentTime)}</span><input aria-label="Track progress" type="range" min="0" max={duration || 100} value={Math.min(currentTime, duration || 100)} onChange={seek} style={{ '--progress': `${duration ? (currentTime / duration) * 100 : 0}%` }} /><span>{formatTime(duration)}</span></div>
          <div className="transport">
            <button className="icon-button" onClick={() => jump(-10)} aria-label="Back ten seconds"><SkipBack size={19} /></button>
            <button className="play-button" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
            <button className="icon-button" onClick={() => jump(10)} aria-label="Forward ten seconds"><SkipForward size={19} /></button>
            <div className="volume-control"><Volume2 size={16} /><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></div>
          </div>
          <div className="player-footnote"><Headphones size={14} /> Audio is processed locally in your browser.</div>
          <audio ref={audioRef} src={fileUrl || undefined} />
        </div>

        <div className="lyrics-card">
          <div className="section-heading"><span><Mic2 size={16} /> LIVE LYRICS</span><span className="sync-pill"><span /> {lyricsSource === 'Illustrative demo' ? 'DEMO TIMESTAMPS' : 'LRC SYNC'}</span></div>
          <div className="lyrics-lookup">
            <input aria-label="Song title" value={trackTitle} onChange={(event) => setTrackTitle(event.target.value)} placeholder="Song title" />
            <input aria-label="Artist" value={trackArtist} onChange={(event) => setTrackArtist(event.target.value)} placeholder="Artist name" />
            <span className="lyrics-lookup-status">{lyricsLoading ? 'Searching…' : lyricsStatus}</span>
          </div>
          <div className="lyrics-window" ref={lyricsBoxRef}>
            {lyrics.map((line, index) => <p key={line.time + '-' + index} className={`lyric-line ${index === activeIndex ? 'active' : ''} ${index < activeIndex ? 'past' : ''} ${index > activeIndex ? 'future' : ''}`}>{line.text}</p>)}
            {activeIndex < 0 && <p className="lyrics-wait">Lyrics will begin with the track.</p>}
          </div>
          <div className="lyrics-tools">
            <button className="secondary-button" onClick={() => lrcRef.current?.click()}><FileText size={14} /> Load .LRC lyrics</button>
            <button className="secondary-button" onClick={() => setStudioOpen((open) => !open)}><Mic2 size={14} /> Create my lyrics</button>
            <input ref={lrcRef} type="file" accept=".lrc,text/plain" hidden onChange={loadLyrics} />
            <span>{lyricsSource}</span>
          </div>
          {studioOpen && (
            <div className="lyric-studio">
              <div className="studio-heading"><div><strong>MAKE YOUR OWN LYRICS</strong><small>One lyric line per row.</small></div><button className="studio-close" onClick={() => setStudioOpen(false)}>×</button></div>
              <div className="studio-audio-picker">
                <div><strong>{file ? "Audio ready" : "No audio selected"}</strong><small>{file ? file.name : "Choose the song you want to transcribe and sync."}</small></div>
                <button className="secondary-button" onClick={() => fileRef.current?.click()}>{file ? "Change audio" : "Choose audio"}</button>
              </div>
              <button className="secondary-button studio-convert" onClick={transcribeAudio} disabled={!file || transcribing}><AudioLines size={14} /> {transcribing ? 'Converting audio…' : 'Convert Audio to Lyrics'}</button>
              {transcriptionStatus && <p className="studio-note" role="status">{transcriptionStatus}</p>}
              <textarea className="studio-input" value={studioDraft} onChange={(event) => setStudioDraft(event.target.value)} placeholder={"AI transcript will appear here. You can edit it, or paste your own lyrics..."} rows={4} />
              <p className="studio-note">Whisper AI runs in your browser. The model downloads the first time; song vocals may need manual correction.</p>
              <button className="secondary-button studio-prepare" onClick={prepareStudioLines}>Prepare lyric lines</button>
              {studioLines.length > 0 && <div className="studio-line-list">{studioLines.map((line, index) => (
                <div className="studio-line" key={index}><span className="studio-line-number">{String(index + 1).padStart(2, "0")}</span>
                  <input aria-label={"Lyric line " + (index + 1)} value={line.text} onChange={(event) => setStudioLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item))} />
                  <span className="studio-time">{line.time === null ? "--:--" : formatTime(line.time)}</span><button className="studio-sync" onClick={() => syncStudioLine(index)}>Sync</button></div>
              ))}</div>}
              <div className="studio-actions"><button className="secondary-button" onClick={exportStudioLrc}>Export .LRC</button><button className="secondary-button studio-apply" onClick={applyStudioLyrics}>Use in LIVE LYRICS</button></div>
            </div>
          )}
          <p className="lyrics-disclaimer">{lyricsSource === 'Illustrative demo' ? 'These are sample lines. Load your own timestamped .lrc file to sync lyrics to your song.' : 'Lyrics are synced using timestamps from your selected LRC file.'}</p>
        </div>
      </section>

      {message && <p className="status-message" role="status">{message}</p>}

      <section className="mood-section">
        <div className="mood-heading"><div><div className="eyebrow"><Sparkles size={13} /> SET THE ATMOSPHERE</div><h2>Choose your <em>feeling.</em></h2></div><p>Choose a visual direction. The orb and sound bars now react to the actual audio signal.</p></div>
        <div className="mood-grid">
          {moods.map((item) => <button key={item.id} className={`mood-tile ${item.className} ${mood === item.id ? 'selected' : ''}`} onClick={() => { setMood(item.id); setManualMood(true); }}><span className="mood-swatch" /><span><strong>{item.label}</strong><small>{item.note}</small></span><span className="mood-check">{mood === item.id ? '✓' : '+'}</span></button>)}
        </div>
        {manualMood && <p className="mood-feedback">Atmosphere set to <strong>{currentMood.label}</strong>. Automatic mood interpretation is a later feature.</p>}
      </section>

      <footer className="footer"><a className="brand" href="#"><span className="brand-mark"><Waves size={16} /></span><span>LYRIC<span className="brand-light">FLOW</span></span></a><span>MADE TO FEEL, NOT JUST HEAR.</span><span>EARLY ACCESS · 0.2.0</span></footer>
    </main>
  );
}