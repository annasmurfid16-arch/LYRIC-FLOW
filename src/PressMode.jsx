import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Newspaper, Sparkles, RefreshCw, Radio, Archive, ExternalLink, Image as ImageIcon, Search, ChevronDown } from 'lucide-react';
import './press.css';

const PRESS_LIBRARY = {
  memory: {
    label: 'MEMORY & NOSTALGIA',
    emotion: 'Nostalgic · Reflective',
    headline: 'THE PAST NEVER STAYS STILL',
    deck: 'How ordinary places become extraordinary archives of memory.',
    fragment: 'A photograph can hold a place in time long after the moment has passed.',
    keywords: ['memory', 'nostalgia', 'photography', 'past'],
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1000&q=85',
    color: 'amber',
    archive: 'Memory is not a perfect recording. It is a story we keep revisiting.',
  },
  longing: {
    label: 'LOVE & DISTANCE',
    emotion: 'Longing · Intimate',
    headline: 'THE DISTANCE BETWEEN TWO HEARTS',
    deck: 'Letters, places and the quiet rituals of missing someone.',
    fragment: 'Some connections remain present even when two people are far apart.',
    keywords: ['connection', 'distance', 'letters', 'relationships'],
    image: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=1000&q=85',
    color: 'rose',
    archive: 'An editorial study of closeness, absence and the spaces in between.',
  },
  solitude: {
    label: 'LONELINESS & CITY LIFE',
    emotion: 'Quiet · Melancholic',
    headline: 'ALONE IN A CITY THAT NEVER SLEEPS',
    deck: 'A visual notebook about solitude in crowded places.',
    fragment: 'Crowded streets do not always make the world feel less lonely.',
    keywords: ['city', 'solitude', 'night', 'urban life'],
    image: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1000&q=85',
    color: 'blue',
    archive: 'A collection of quiet city moments and the people moving through them.',
  },
  hope: {
    label: 'CHANGE & NEW BEGINNINGS',
    emotion: 'Hopeful · Open',
    headline: 'A NEW PAGE IS WAITING',
    deck: 'Small signs of change, resilience and the possibility of beginning again.',
    fragment: 'A new chapter rarely announces itself. Sometimes it starts quietly.',
    keywords: ['change', 'hope', 'future', 'beginnings'],
    image: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1000&q=85',
    color: 'green',
    archive: 'An editorial collection about renewal, growth and looking forward.',
  },
  energy: {
    label: 'CULTURE & MOVEMENT',
    emotion: 'Energetic · Bold',
    headline: 'THE WORLD IS ALWAYS IN MOTION',
    deck: 'Sound, street culture and the restless energy of a changing generation.',
    fragment: 'Every generation finds a new rhythm for telling its own story.',
    keywords: ['culture', 'music', 'movement', 'youth'],
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1000&q=85',
    color: 'red',
    archive: 'A visual notebook about music, public spaces and contemporary culture.',
  },
};

function understandLyric(text = '') {
  const value = text.toLowerCase();
  if (/remember|memory|memories|yesterday|past|used to|once|again/.test(value)) return 'memory';
  if (/miss|love|heart|you|together|apart|distance|goodbye|without/.test(value)) return 'longing';
  if (/alone|lonely|silence|quiet|empty|night|dark|rain/.test(value)) return 'solitude';
  if (/hope|tomorrow|begin|start|change|light|rise|future|new/.test(value)) return 'hope';
  if (/dance|move|fire|beat|run|wild|city|alive|sound/.test(value)) return 'energy';
  return 'memory';
}

export default function PressMode({ lyric = '', trackTitle = '', mood = 'romantic', standalone = false }) {
  const [enabled, setEnabled] = useState(standalone);
  const [tab, setTab] = useState('archive');
  const [density, setDensity] = useState('balanced');
  const [refresh, setRefresh] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const videoInputRef = useRef(null);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  const handleVideoFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    setVideoUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return URL.createObjectURL(selected); });
    event.target.value = '';
  };
  const category = useMemo(() => understandLyric(lyric), [lyric]);
  const story = PRESS_LIBRARY[category];
  const hasLyric = Boolean(lyric && lyric.trim());
  const lyricHeadline = lyric.trim().replace(/\\s+/g, ' ');
  const collageKey = `${category}-${lyricHeadline}-${refresh}`;
  const moodLabel = mood === 'hiphop' ? 'HIP-HOP' : mood.toUpperCase();

  return (
    <section className={`press-feature ${enabled ? 'press-enabled' : ''} press-${story.color}`} aria-label="PRESS lyric archive">
      <div className="press-feature-heading">
        <div className="press-brand-lockup">
          <span className="press-brand-icon"><Newspaper size={19} /></span>
          <div><span className="press-overline">A NEW LYRIC-FLOW EXPERIENCE</span><h2>PRESS<span>.</span> <small>LYRIC ARCHIVE</small></h2></div>
        </div>
        {!standalone && <button className={`press-enable-button ${enabled ? 'is-on' : ''}`} onClick={() => setEnabled((value) => !value)} type="button">
          {enabled ? 'Disable PRESS' : 'Enable PRESS'}
        </button>}
      </div>

      <div className="press-intro-row">
        <p>Turn each lyric into a living editorial collage. Meaning-aware visuals, clippings and stories — alongside your existing lyric modes.</p>
        <span className="press-mode-tag"><Sparkles size={12} /> ADD-ON MODE</span>
      </div>

      {enabled && (
        <div className="press-workspace">
          <div className="press-toolbar">
            <div className="press-tabs" role="tablist" aria-label="PRESS content source">
              <button type="button" className={tab === 'live' ? 'active' : ''} onClick={() => setTab('live')}><Radio size={13}/> LIVE</button>
              <button type="button" className={tab === 'archive' ? 'active' : ''} onClick={() => setTab('archive')}><Archive size={13}/> ARCHIVE</button>
            </div>
            <div className="press-toolbar-actions">
              <button type="button" className="press-video-pick" onClick={() => videoInputRef.current?.click()}><ImageIcon size={12}/>{videoUrl ? "Change video" : "Use video"}</button>
              {videoUrl && <button type="button" className="press-video-clear" onClick={() => setVideoUrl("")}>Use photo</button>}
              <label className="press-density">LAYOUT
                <select value={density} onChange={(event) => setDensity(event.target.value)}>
                  <option value="compact">Compact</option><option value="balanced">Balanced</option><option value="editorial">Editorial</option>
                </select>
              </label>
              <input ref={videoInputRef} className="press-video-input" type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime" onChange={handleVideoFile} />
            </div>
          </div>

          {tab === 'live' ? (
            <div className="press-live-notice">
              <div className="press-live-icon"><Search size={18}/></div>
              <div><strong>Live search connector is not connected yet.</strong><p>PRESS is reading the active lyric and preparing search keywords. Current headlines and photos will only appear after a news/image provider is connected. No sample content is presented as breaking news.</p></div>
              <span className="press-connection-state">NOT CONNECTED</span>
            </div>
          ) : (
            <div className={`press-collage press-density-${density}`} key={collageKey}>
              <div className="press-paper-masthead"><span>THE LYRIC ARCHIVE</span><span>VOL. 001 · EDITORIAL NOTES</span></div>
              <article className="press-headline-card">
                <span className="press-kicker">{hasLyric ? `ACTIVE LYRIC · ${story.label}` : story.label}</span>
                <h3>{hasLyric ? lyricHeadline : story.headline}</h3>
                <p>{story.deck}</p>
                <span className="press-rule"></span>
                <small>THEME DETECTED · {story.emotion}</small>
              </article>
              <figure className={"press-photo-card " + (videoUrl ? "has-video" : "")}>
                {videoUrl ? <video key={videoUrl} src={videoUrl} autoPlay muted loop playsInline controls aria-label="Your selected editorial video" /> : <img src={story.image} alt="Editorial mood photograph illustrating the lyric theme" />}
                <figcaption><ImageIcon size={11}/> {videoUrl ? "LOCAL VIDEO · LOOPING PREVIEW" : "EDITORIAL MOOD IMAGE · ILLUSTRATIVE"}</figcaption>
              </figure>
              <aside className="press-floating-clipping press-floating-one"><span>FIELD NOTE / 01</span><strong>{story.keywords[0]?.toUpperCase()} IN MOTION</strong><p>{story.deck}</p></aside>
              <aside className="press-floating-clipping press-floating-two"><span>LYRIC FRAGMENT</span><p>“{hasLyric ? lyricHeadline : story.fragment}”</p></aside>
              <article className="press-fragment-card">
                <span>FOUND IN THE ARCHIVE / 0{(refresh % 4) + 1}</span>
                <blockquote>“{story.fragment}”</blockquote>
              </article>
              <aside className="press-stamp-card"><span>PRESS</span><strong>{category.toUpperCase()}</strong><small>MOOD FILE</small></aside>
              <article className="press-editor-note">
                <span>EDITOR'S NOTE</span>
                <p>{story.archive}</p>
              </article>
              <div className="press-paper-footer"><span>KEYWORDS · {story.keywords.join(' / ')}</span><span>END OF CLIPPING</span></div>
            </div>
          )}

          <div className="press-analysis">
            <div className="press-analysis-title"><Sparkles size={14}/><strong>LYRIC MEANING ENGINE</strong><span>LOCAL DEMO ANALYSIS</span></div>
            <div className="press-current-line">{hasLyric ? lyric : 'Waiting for an active lyric line…'}</div>
            <div className="press-analysis-meta">
              <span><small>DETECTED THEME</small><strong>{hasLyric ? story.label : '—'}</strong></span>
              <span><small>EMOTION</small><strong>{hasLyric ? story.emotion : '—'}</strong></span>
              <span><small>PLAYER MOOD</small><strong>{moodLabel}</strong></span>
            </div>
          </div>
          <div className="press-footer-actions">
            <span>{trackTitle ? `NOW PLAYING · ${trackTitle}` : 'NO TRACK TITLE PROVIDED'}</span>
            <button type="button" onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={13}/> Rearrange collage</button>
          </div>
        </div>
      )}
      <div className="press-feature-footnote"><span>PRESS IS AN OPTIONAL MODE</span><span>EXISTING LYRIC MODES REMAIN UNCHANGED</span></div>
    </section>
  );
}
