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

const STOP_WORDS = new Set(['the','and','you','your','are','was','were','for','with','from','that','this','but','not','all','any','its','im','ive','we','our','they','them','his','her','she','him','have','has','had','will','would','could','should','can','did','does','into','over','under','when','where','what','who','why','how','then','than','just','like','about','there','here','too','very','again','away','out','off','on','in','to','of','a','an','is','be','my','me','i']);
function makeSearchQuery(context = '', trackTitle = '', trackArtist = '') {
  const text = [context, trackTitle, trackArtist].filter(Boolean).join(' ');
  const words = (text.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter((word) => !STOP_WORDS.has(word));
  const counts = new Map();
  words.forEach((word) => counts.set(word, (counts.get(word) || 0) + 1));
  return [...new Set([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([word]) => word))].slice(0, 7).join(' OR ');
}
function highlightLyricWords(text = '', lyric = '') {
  const terms = [...new Set((lyric.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter((word) => !STOP_WORDS.has(word)))];
  if (!terms.length || !text) return text;
  const pattern = new RegExp('(' + terms.join('|') + ')', 'ig');
  return String(text).split(pattern).map((part, index) => terms.includes(part.toLowerCase()) ? <mark className="press-lyric-highlight" key={index}>{part}</mark> : part);
}

const PRESS_IMAGE_DB = 'lyric-flow-press-images';
function openPressImageDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PRESS_IMAGE_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function readPressImages() {
  const db = await openPressImageDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction('images', 'readonly').objectStore('images').getAll();
    request.onsuccess = () => { db.close(); resolve(request.result || []); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}
async function savePressImage(record) {
  const db = await openPressImageDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction('images', 'readwrite').objectStore('images').put(record);
    request.onsuccess = () => { db.close(); resolve(); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}
function understandLyric(text = '') {
  const value = text.toLowerCase();
  if (/remember|memory|memories|yesterday|past|used to|once|again/.test(value)) return 'memory';
  if (/miss|love|heart|you|together|apart|distance|goodbye|without/.test(value)) return 'longing';
  if (/alone|lonely|silence|quiet|empty|night|dark|rain/.test(value)) return 'solitude';
  if (/hope|tomorrow|begin|start|change|light|rise|future|new/.test(value)) return 'hope';
  if (/dance|move|fire|beat|run|wild|city|alive|sound/.test(value)) return 'energy';
  return 'memory';
}

export default function PressMode({ lyric = '', lyricIndex = null, contextLines = [], trackTitle = '', trackArtist = '', mood = 'romantic', standalone = false }) {
  const [enabled, setEnabled] = useState(standalone);
  const [tab, setTab] = useState('archive');
  const [density, setDensity] = useState('balanced');
  const [archiveStyle, setArchiveStyle] = useState('newspaper');
  const [popupStyle, setPopupStyle] = useState('headline');
  const [refresh, setRefresh] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [userImages, setUserImages] = useState([]);
  const [activeUserImageId, setActiveUserImageId] = useState('');
  const [imageMessage, setImageMessage] = useState('');
  const imageInputRef = useRef(null);
  useEffect(() => {
    let active = true;
    let urls = [];
    readPressImages().then((records) => {
      if (!active) return;
      const mapped = records.map((record) => ({ ...record, url: URL.createObjectURL(record.blob) }));
      urls = mapped.map((record) => record.url);
      setUserImages(mapped);
      if (mapped.length) setActiveUserImageId((current) => current || mapped[0].id);
    }).catch(() => { if (active) setImageMessage('Could not load saved images from this browser.'); });
    return () => { active = false; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, []);
  const handleImageFiles = async (event) => {
    const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith('image/'));
    if (!files.length) { event.target.value = ''; return; }
    try {
      const additions = [];
      for (const file of files) {
        const id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2);
        const record = { id, name: file.name, type: file.type, blob: file, createdAt: Date.now() };
        await savePressImage(record);
        additions.push({ ...record, url: URL.createObjectURL(file) });
      }
      setUserImages((current) => [...current, ...additions]);
      setActiveUserImageId(additions[0].id);
      setVideoUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return ''; });
      setImageMessage(additions.length + ' image' + (additions.length > 1 ? 's' : '') + ' added to your archive.');
    } catch {
      setImageMessage('Image could not be saved. Try a smaller image or another format.');
    }
    event.target.value = '';
  };
  const activeUserImage = userImages.find((item) => item.id === activeUserImageId);
  const previousLyricIndexRef = useRef(lyricIndex);
  const previousLyricTextRef = useRef(lyric);
  useEffect(() => {
    const indexChanged = lyricIndex !== null && lyricIndex !== undefined &&
      previousLyricIndexRef.current !== null && previousLyricIndexRef.current !== undefined &&
      lyricIndex !== previousLyricIndexRef.current;
    const textChanged = String(lyric || '').trim() !== String(previousLyricTextRef.current || '').trim();
    if ((indexChanged || textChanged) && userImages.length > 1) {
      setActiveUserImageId((currentId) => {
        const currentIndex = userImages.findIndex((item) => item.id === currentId);
        return userImages[(currentIndex + 1 + userImages.length) % userImages.length].id;
      });
      setVideoUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return ''; });
    }
    previousLyricIndexRef.current = lyricIndex;
    previousLyricTextRef.current = lyric;
  }, [lyric, lyricIndex, userImages]);


  const [liveArticles, setLiveArticles] = useState([]);
  const [liveImages, setLiveImages] = useState([]);
  const [liveStatus, setLiveStatus] = useState('Waiting for lyric…');
  const [liveQuery, setLiveQuery] = useState('');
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
  const liveContext = (contextLines.length ? contextLines : [lyric]).join(' ');
  useEffect(() => {
    if (tab !== 'live') return undefined;
    const query = makeSearchQuery(liveContext, trackTitle, trackArtist);
    if (!query) { setLiveArticles([]); setLiveImages([]); setLiveQuery(''); setLiveStatus('Waiting for an active lyric and song context…'); return undefined; }
    const controller = new AbortController();
    setLiveStatus('Reading surrounding lyrics and searching related news…');
    const timer = window.setTimeout(async () => {
      setLiveQuery(query);
      const url = 'https://api.gdeltproject.org/api/v2/doc/doc?query=' + encodeURIComponent(query) + '&mode=ArtList&maxrecords=12&format=json&sort=DateDesc';
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('News search unavailable (' + response.status + ')');
        const data = await response.json();
        if (controller.signal.aborted) return;
        const articles = Array.isArray(data.articles) ? data.articles.filter((item) => item.title && item.url) : [];
        setLiveArticles(articles); setLiveImages([]);
        setLiveStatus(articles.length ? 'Found ' + articles.length + ' related news stories. Matching lyric words are highlighted.' : 'No related news found for this context. Try another lyric section or use ARCHIVE.');
      } catch (error) {
        if (controller.signal.aborted) return;
        setLiveArticles([]); setLiveImages([]);
        setLiveStatus('Live news search could not be reached. ' + (error?.message || 'Check your connection.'));
      }
    }, 2200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [tab, lyric, liveContext, trackTitle, trackArtist, refresh]);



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
              <button type="button" className="active" aria-selected="true"><Archive size={13}/> ARCHIVE</button>
              <span className="press-live-paused">LIVE · COMING LATER</span>
            </div>
            <div className="press-toolbar-actions">
              <button type="button" className="press-video-pick" onClick={() => imageInputRef.current?.click()}><ImageIcon size={12}/>Add image</button>
              <input ref={imageInputRef} className="press-video-input" type="file" accept="image/*" multiple onChange={handleImageFiles} />
              <select className="press-image-select" aria-label="Choose archive image" value={activeUserImageId} onChange={(event) => setActiveUserImageId(event.target.value)}>
                <option value="">Built-in image</option>
                {userImages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
                            <button type="button" className="press-video-pick" onClick={() => videoInputRef.current?.click()}><ImageIcon size={12}/>{videoUrl ? "Change video" : "Use video"}</button>
              {videoUrl && <button type="button" className="press-video-clear" onClick={() => setVideoUrl("")}>Use photo</button>}
              <label className="press-density">STYLE
                <select value={archiveStyle} onChange={(event) => setArchiveStyle(event.target.value)}>
                  <option value="newspaper">Classic Newspaper</option>
                  <option value="scrapbook">Memory Scrapbook</option>
                  <option value="magazine">Editorial Magazine</option>
                  <option value="polaroid">Polaroid Journal</option>
                  <option value="contact">Film Contact Sheet</option>
                  <option value="minimal">Minimal Gallery</option>
                  <option value="noir">Noir Press</option>
                </select>
              </label>
              <label className="press-density">DENSITY
                <select value={density} onChange={(event) => setDensity(event.target.value)}>
                  <option value="compact">Compact</option><option value="balanced">Balanced</option><option value="editorial">Editorial</option>
                </select>
              </label>
              <label className="press-density">POP-UP
                <select value={popupStyle} onChange={(event) => setPopupStyle(event.target.value)}>
                  <option value="headline">Press Headline</option>
                  <option value="typewriter">Typewriter Note</option>
                  <option value="polaroid">Polaroid Note</option>
                  <option value="cinematic">Cinematic Caption</option>
                  <option value="floating">Floating Editorial</option>
                  <option value="diary">Diary Fragment</option>
                  <option value="random">Random Style</option>
                </select>
              </label>
              <input ref={videoInputRef} className="press-video-input" type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime" onChange={handleVideoFile} />
            </div>
          </div>
          {imageMessage && <p className="press-image-message" role="status">{imageMessage}</p>}

          {false ? (
            <div className="press-live-results">
              <div className="press-live-status"><span><Radio size={13}/> LIVE NEWS CONTEXT</span><strong>{liveStatus}</strong>{liveQuery && <small>SEARCH · {liveQuery}</small>}</div>
              {liveArticles.length > 0 ? (
                <div className="press-live-collage">
                  {liveArticles.slice(0, 8).map((article, index) => {
                    const title = article.title || 'Open article';
                    const imageUrl = article.socialimage || article.image || '';
                    const date = article.seendate ? new Date(article.seendate.slice(0,4)+'-'+article.seendate.slice(4,6)+'-'+article.seendate.slice(6,8)).toLocaleDateString() : 'Date unavailable';
                    return (
                      <article className="press-live-story" key={article.url || index}>
                        {imageUrl ? <a className="press-live-story-image" href={article.url} target="_blank" rel="noreferrer"><img src={imageUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }}/></a> : <div className="press-live-story-no-image">EDITORIAL IMAGE NOT PROVIDED BY SOURCE</div>}
                        <div className="press-live-story-copy">
                          <span>LIVE NEWS · {article.domain || 'WEB SOURCE'} · {date}</span>
                          <a className="press-live-story-title" href={article.url} target="_blank" rel="noreferrer">{highlightLyricWords(title, lyric)} <ExternalLink size={11}/></a>
                          <small>Matching lyric words are highlighted. Related coverage is not presented as a lyric quotation.</small>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="press-live-notice">
                  <div className="press-live-icon"><Search size={18}/></div>
                  <div><strong>{liveStatus}</strong><p>PRESS searches news using the current lyric, nearby lines, song title and artist. No AI is used. If no related story is found, it will not fill the page with unrelated stock illustrations.</p></div>
                </div>
              )}
            </div>
          ) : (
            <div className={`press-collage press-density-${density} press-style-${archiveStyle}`} key={`${collageKey}-${archiveStyle}`}>
              <div className="press-paper-masthead"><span>THE LYRIC ARCHIVE</span><span>VOL. 001 · EDITORIAL NOTES</span></div>
              <div className="press-editorial-fill" aria-hidden="true">
                <section className="press-fill-column"><strong>NOTES FROM THE CITY</strong><p>Somewhere between familiar streets and unfamiliar faces, small stories keep unfolding.</p></section>
                <section className="press-fill-column"><strong>THE THINGS WE KEEP</strong><p>A folded note. An old photograph. A voice remembered long after the room falls quiet.</p></section>
                <section className="press-fill-column"><strong>FRAGMENTS OF A DAY</strong><p>Morning light on empty windows, footsteps fading down the hall, the last train heading home.</p></section>
                <section className="press-fill-column"><strong>IN THE MARGINS</strong><p>Not every thought needs an ending. Some are meant to stay here, between one page and the next.</p></section>
                <section className="press-fill-column"><strong>AFTER THE MOMENT</strong><p>Time moves on; little details remain, waiting to be noticed again.</p></section>
                <section className="press-fill-column"><strong>ARCHIVE / DAILY LIFE</strong><p>Collected impressions, passing feelings, and ordinary moments worth keeping.</p></section>
                <span className="press-fill-mark">✳ EDITORIAL NOTES · MEMORY / PLACES / PEOPLE / TIME · VOL. 001</span>
              </div>
              <article className="press-headline-card">
                <span className="press-kicker">{hasLyric ? `ACTIVE LYRIC · ${story.label}` : story.label}</span>
                <h3>{hasLyric ? lyricHeadline : story.headline}</h3>
                <p>{story.deck}</p>
                <span className="press-rule"></span>
                <small>THEME DETECTED · {story.emotion}</small>
              </article>
              <figure className={"press-photo-card " + (videoUrl ? "has-video" : "")}>
                {videoUrl ? <video key={videoUrl} src={videoUrl} autoPlay muted loop playsInline controls aria-label="Your selected editorial video" /> : <img src={activeUserImage?.url || story.image} alt={activeUserImage?.name || "Editorial mood photograph illustrating the lyric theme"} />}
                <figcaption><ImageIcon size={11}/> {videoUrl ? "LOCAL VIDEO · LOOPING PREVIEW" : activeUserImage ? "YOUR IMAGE · LOCAL ARCHIVE" : "EDITORIAL MOOD IMAGE · ILLUSTRATIVE"}</figcaption>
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

          <div className={`press-lyric-popup press-popup-${popupStyle === 'random' ? ['headline','typewriter','polaroid','cinematic','floating','diary'][refresh % 6] : popupStyle}`} key={`${lyricHeadline}-${refresh}-${popupStyle}`} aria-live="polite">
            <span className="press-popup-label">{popupStyle === 'random' ? 'RANDOM ARCHIVE NOTE' : 'ACTIVE LYRIC · POP-UP'}</span>
            <p>{hasLyric ? lyricHeadline : 'Your next lyric will appear here…'}</p>
            <small>{story.emotion} · {story.label}</small>
          </div>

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
            <button type="button" onClick={() => {
              setRefresh((value) => value + 1);
              if (userImages.length > 1) {
                const currentIndex = userImages.findIndex((item) => item.id === activeUserImageId);
                const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % userImages.length;
                setActiveUserImageId(userImages[nextIndex].id);
                setVideoUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return ''; });
                setImageMessage(`Showing image ${nextIndex + 1} of ${userImages.length}: ${userImages[nextIndex].name}`);
              }
            }}><RefreshCw size={13}/> Rearrange collage</button>
          </div>
        </div>
      )}
      <div className="press-feature-footnote"><span>PRESS IS AN OPTIONAL MODE</span><span>EXISTING LYRIC MODES REMAIN UNCHANGED</span></div>
    </section>
  );
}
