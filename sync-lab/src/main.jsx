import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, AudioLines, Check, ChevronDown, CircleHelp, Clock3, Download, FileAudio, FileText, Music2, Pause, Play, Plus, RefreshCw, Sparkles, Upload, WandSparkles, X } from 'lucide-react';
import './styles.css';

function parseLrc(source) {
  const rows = [];
  for (const line of source.replace(/\uFEFF/g, '').split(/\r?\n/)) {
    const tags = [...line.matchAll(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g)];
    if (!tags.length) continue;
    const text = line.replace(/\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g, '').trim();
    tags.forEach(tag => rows.push({ time: Number(tag[1]) * 60 + Number(tag[2]), text }));
  }
  return rows.sort((a,b) => a.time-b.time);
}
const stamp = n => { const t=Math.max(0,n||0); return String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0'); };
function App() {
  const audioRef=useRef(null), audioInput=useRef(null), lrcInput=useRef(null);
  const [audio,setAudio]=useState(null), [audioUrl,setAudioUrl]=useState(''), [lyrics,setLyrics]=useState([]), [playing,setPlaying]=useState(false), [now,setNow]=useState(0), [duration,setDuration]=useState(0), [busy,setBusy]=useState(false), [notice,setNotice]=useState('Upload audio dan file LRC untuk memulai eksperimen.'), [mode,setMode]=useState('idle');
  useEffect(()=>()=>{ if(audioUrl) URL.revokeObjectURL(audioUrl); },[audioUrl]);
  useEffect(()=>{ const el=audioRef.current; if(!el)return; const tick=()=>setNow(el.currentTime||0); const meta=()=>setDuration(el.duration||0); const end=()=>setPlaying(false); el.addEventListener('timeupdate',tick);el.addEventListener('loadedmetadata',meta);el.addEventListener('ended',end);return()=>{el.removeEventListener('timeupdate',tick);el.removeEventListener('loadedmetadata',meta);el.removeEventListener('ended',end)};},[audioUrl]);
  const active=useMemo(()=>{let n=-1;lyrics.forEach((l,i)=>{if(now>=l.time)n=i});return n},[now,lyrics]);
  const chooseAudio=e=>{const f=e.target.files?.[0];if(!f)return;if(!f.type.startsWith('audio/')){setNotice('File harus berupa audio.');return;}if(audioUrl)URL.revokeObjectURL(audioUrl);setAudio(f);setAudioUrl(URL.createObjectURL(f));setNotice('Audio siap. Sekarang masukkan lirik bertimestamp (.lrc).');e.target.value='';};
  const chooseLrc=async e=>{const f=e.target.files?.[0];if(!f)return;const parsed=parseLrc(await f.text());if(!parsed.length){setNotice('Timestamp tidak ditemukan. Gunakan file .lrc yang valid.');return;}setLyrics(parsed);setNotice(parsed.length+' baris lirik berhasil dimuat.');e.target.value='';};
  const seek=t=>{if(audioRef.current){audioRef.current.currentTime=t;setNow(t)}};
  const toggle=async()=>{if(!audioRef.current)return;if(playing){audioRef.current.pause();setPlaying(false)}else{await audioRef.current.play();setPlaying(true)}};
  const exportLrc=()=>{const body=lyrics.map(l=>'['+stamp(l.time).replace(/^0/,'')+']'+l.text).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download='aligned-lyrics.lrc';a.click();URL.revokeObjectURL(a.href);};
  const align=async()=>{if(!audio||!lyrics.length){setNotice('Tambahkan audio dan lirik terlebih dahulu.');return;}setBusy(true);setMode('queued');setNotice('Prototype siap menerima backend AI. Model alignment belum terpasang, jadi belum ada timestamp AI yang dihitung.');setTimeout(()=>setBusy(false),500);};
  return <div className="app"><header className="nav"><a className="brand"><span className="brandIcon"><AudioLines size={19}/></span>LYRIC<span>SYNC LAB</span></a><div className="navRight"><span className="statusDot"/> EXPERIMENTAL WORKSPACE <span className="version">V 0.1</span></div></header>
  <main><section className="intro"><div className="eyebrow"><Sparkles size={14}/> SINGING-AWARE ALIGNMENT WORKBENCH</div><h1>Make every line<br/><em>hit the moment.</em></h1><p>Eksperimen penyelarasan lirik dengan audio. Siapkan lagu dan lirik, lalu uji hasil alignment sebelum diekspor ke LYRIC-FLOW.</p></section>
  <section className="workspace">
    <div className="sectionHead"><div><span className="step">01 / SOURCE</span><h2>Masukkan sumber</h2></div><span className="muted">Audio + timestamp lyrics</span></div>
    <div className="sourceGrid">
      <button className={'drop '+(audio?'ready':'')} onClick={()=>audioInput.current?.click()}><input ref={audioInput} type="file" accept="audio/*" hidden onChange={chooseAudio}/><span className="dropIcon"><FileAudio size={22}/></span><b>{audio?'Audio dipilih':'Pilih file audio'}</b><small>{audio?audio.name:'MP3, WAV, M4A · pilih dari perangkat'}</small><span className="dropAction"><Upload size={14}/> {audio?'Ganti audio':'Browse audio'}</span></button>
      <button className={'drop '+(lyrics.length?'ready':'')} onClick={()=>lrcInput.current?.click()}><input ref={lrcInput} type="file" accept=".lrc,.txt" hidden onChange={chooseLrc}/><span className="dropIcon"><FileText size={22}/></span><b>{lyrics.length?lyrics.length+' baris lirik dimuat':'Masukkan file lirik'}</b><small>{lyrics.length?'Lirik bertimestamp siap diperiksa':'Format .LRC · wajib ada timestamp awal'}</small><span className="dropAction"><Upload size={14}/> Browse lyrics</span></button>
    </div>
    {audio&&<div className="track"><div className="trackArt"><Music2 size={23}/></div><div className="trackInfo"><b>{audio.name.replace(/\.[^.]+$/,'')}</b><small>{(audio.size/1024/1024).toFixed(2)} MB · {duration?stamp(duration):'Membaca durasi…'}</small></div><button className="iconBtn" onClick={()=>{setAudio(null);setAudioUrl('');setPlaying(false);setNow(0)}}><X size={17}/></button></div>}
    <div className="sectionHead second"><div><span className="step">02 / ALIGNMENT</span><h2>AI alignment studio</h2></div><span className="pill"><span/> BACKEND NOT CONNECTED</span></div>
    <div className="alignPanel"><div className="alignVisual"><div className="orbit orbitA"/><div className="orbit orbitB"/><div className="orbCore"><WandSparkles size={26}/></div><div className="orbitDot d1"/><div className="orbitDot d2"/></div><div className="alignCopy"><h3>Align lyrics to the vocal.</h3><p>Targetnya bukan transkripsi ulang. Model akan mencoba menemukan posisi waktu setiap baris lirik yang sudah tersedia di dalam audio lagu.</p><button className="primary" onClick={align} disabled={busy||!audio||!lyrics.length}>{busy?<RefreshCw className="spin" size={16}/>:<Sparkles size={16}/>} {busy?'Preparing…':'Test AI alignment'}</button><small className="notice">{notice}</small></div></div>
    <div className="sectionHead second"><div><span className="step">03 / REVIEW</span><h2>Review timestamp</h2></div><span className="muted">{lyrics.length} LINES</span></div>
    <div className="player"><button className="play" onClick={toggle} disabled={!audio}>{playing?<Pause size={18}/>:<Play size={18} fill="currentColor"/>}</button><div className="playerBody"><div className="playerTimes"><b>{stamp(now)}</b><span>{stamp(duration)}</span></div><input aria-label="Audio progress" type="range" min="0" max={duration||1} step="0.01" value={Math.min(now,duration||0)} onChange={e=>seek(Number(e.target.value))}/></div><VolumeLabel/></div>
    <div className="lyrics">{lyrics.length?lyrics.map((line,i)=><button key={i} className={'lyricRow '+(i===active?'active':'')} onClick={()=>seek(line.time)}><span className="time">{stamp(line.time)}</span><span className="lyricText">{line.text}</span><span className="linePlay">{i===active?<Activity size={16}/>:<Play size={14}/>}</span></button>):<div className="empty"><FileText size={25}/><b>Belum ada lirik</b><span>Upload file .LRC untuk melihat baris dan timestamp di sini.</span></div>}</div>
    <div className="footerActions"><span><CircleHelp size={14}/> Hasil AI nantinya tetap bisa dikoreksi manual.</span><button className="secondary" onClick={exportLrc} disabled={!lyrics.length}><Download size={15}/> Export .LRC</button></div>
  </section><footer>LYRIC SYNC LAB <span>BUILT FOR BETTER TIMING.</span></footer></main>
  {audio&&<audio ref={audioRef} src={audioUrl} preload="metadata"/>}
  </div>;
}
function VolumeLabel(){return <span className="soundLabel"><Activity size={16}/></span>}
createRoot(document.getElementById('root')).render(<App/>);