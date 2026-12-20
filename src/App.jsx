import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Disc3, FolderOpen, Headphones, Maximize2, Mic2, Pause, Play, SkipBack, SkipForward, Sparkles, Volume2, Waves } from 'lucide-react';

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
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return minutes + ':' + seconds;
}

export default function App() {
  const audioRef = useRef(null);
  const fileRef = useRef(null);
  const lyricsBoxRef = useRef(null);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [mood, setMood] = useState('dreamy');
  const [manualMood, setManualMood] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0.18);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeIndex = useMemo(() => {
    let index = 0;
    for (let i = 0; i < demoLyrics.length; i += 1) {
      if (currentTime >= demoLyrics[i].time) index = i;
    }
    return index;
  }, [currentTime]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onDuration = () => setDuration(audio.duration || 0);
    const onEnded = () => setPlaying(false);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onDuration);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onDuration);
      audio.removeEventListener('ended', onEnded);
    };
  }, [fileUrl]);

  useEffect(() => {
    if (!fileUrl) return;
    return () => URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (playing) setAudioLevel(0.12 + Math.random() * 0.72);
      else setAudioLevel(0.12 + Math.random() * 0.12);
    }, 180);
    return () => window.clearInterval(interval);
  }, [playing]);

  useEffect(() => {
    const active = lyricsBoxRef.current?.querySelector('.lyric-line.active');
    active?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !fileUrl) {
      fileRef.current?.click();
      return;
    }
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const loadFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith('audio/')) {
      window.alert('Please choose an audio file.');
      return;
    }
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(selected);
    setFileUrl(URL.createObjectURL(selected));
    setCurrentTime(0);
    setPlaying(false);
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
            <span className="format-note">MP3 · WAV · M4A · FLAC*</span>
          </div>
          <input ref={fileRef} type="file" accept="audio/*" hidden onChange={loadFile} />
        </div>

        <div className="visual-stage" aria-label="Animated mood visual">
          <div className="visual-grain" />
          <div className="orb orb-back" />
          <div className="orb orb-main" style={{ transform: `translate(-50%, -50%) scale(${1 + audioLevel * 0.17})` }} />
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="visual-star star-one">✦</div><div className="visual-star star-two">✧</div><div className="visual-star star-three">·</div>
          <div className="visual-caption"><span>NOW FEELING</span><strong>{currentMood.label}</strong><small>{currentMood.note}</small></div>
          <div className="sound-bars">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ '--bar': `${(0.15 + ((Math.sin(i * 2.3) + 1) / 2) * audioLevel) * 100}%`, '--delay': `${i * -0.035}s` }} />)}</div>
        </div>
      </section>

      <section className="workspace">
        <div className="player-card">
          <div className="section-heading"><span><Disc3 size={16} /> THE LISTENING ROOM</span><span className="subtle-label">YOUR LOCAL MUSIC</span></div>
          <div className="track-info">
            <div className="cover-art"><div className="cover-orb" /><AudioLines size={29} /></div>
            <div className="track-copy"><span className="track-kicker">{file ? 'NOW PLAYING' : 'READY WHEN YOU ARE'}</span><h2>{file ? file.name.replace(/\.[^/.]+$/, '') : 'Choose your first song'}</h2><p>{file ? 'Local audio file' : 'Select an audio file to begin your journey'}</p></div>
          </div>
          <div className="timeline"><span>{formatTime(currentTime)}</span><input aria-label="Track progress" type="range" min="0" max={duration || 100} value={Math.min(currentTime, duration || 100)} onChange={seek} style={{ '--progress': `${duration ? (currentTime / duration) * 100 : 0}%` }} /><span>{formatTime(duration)}</span></div>
          <div className="transport">
            <button className="icon-button" onClick={() => jump(-10)} aria-label="Back ten seconds"><SkipBack size={19} /></button>
            <button className="play-button" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button>
            <button className="icon-button" onClick={() => jump(10)} aria-label="Forward ten seconds"><SkipForward size={19} /></button>
            <div className="volume-control"><Volume2 size={16} /><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></div>
          </div>
          <div className="player-footnote"><Headphones size={14} /> Audio stays in your browser; no upload required.</div>
          <audio ref={audioRef} src={fileUrl || undefined} />
        </div>

        <div className="lyrics-card">
          <div className="section-heading"><span><Mic2 size={16} /> LIVE LYRICS</span><span className="sync-pill"><span /> TIMESTAMP DEMO</span></div>
          <div className="lyrics-window" ref={lyricsBoxRef}>
            {demoLyrics.map((line, index) => <p key={line.time} className={`lyric-line ${index === activeIndex ? 'active' : ''} ${index < activeIndex ? 'past' : ''}`}>{line.text}</p>)}
          </div>
          <p className="lyrics-disclaimer">Demo lyrics are illustrative, not lyrics detected from your selected song.</p>
        </div>
      </section>

      <section className="mood-section">
        <div className="mood-heading"><div><div className="eyebrow"><Sparkles size={13} /> SET THE ATMOSPHERE</div><h2>Choose your <em>feeling.</em></h2></div><p>Pick a visual direction. Later, LYRIC FLOW can suggest a world from the audio itself.</p></div>
        <div className="mood-grid">
          {moods.map((item) => <button key={item.id} className={`mood-tile ${item.className} ${mood === item.id ? 'selected' : ''}`} onClick={() => { setMood(item.id); setManualMood(true); }}><span className="mood-swatch" /><span><strong>{item.label}</strong><small>{item.note}</small></span><span className="mood-check">{mood === item.id ? '✓' : '+'}</span></button>)}
        </div>
        {manualMood && <p className="mood-feedback">Atmosphere changed to <strong>{currentMood.label}</strong>. Audio-driven mood analysis is planned for a later build.</p>}
      </section>

      <footer className="footer"><a className="brand" href="#"><span className="brand-mark"><Waves size={16} /></span><span>LYRIC<span className="brand-light">FLOW</span></span></a><span>MADE TO FEEL, NOT JUST HEAR.</span><span>EARLY ACCESS · 0.1.0</span></footer>
    </main>
  );
}