import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { parseCommand, LANGUAGES } from './nlp.js';
import { catalog, categoryFor, seasonalItems, substitutesFor } from './data.js';
import './styles.css';

const KEY = 'voice-shop-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { list: [], history: [], low: [] }; } catch { return { list: [], history: [], low: [] }; } };
const id = () => crypto.randomUUID?.() || String(Date.now() + Math.random());
const title = (s='') => s.replace(/\b\w/g, c => c.toUpperCase());

function App() {
  const [store, setStore] = useState(load);
  const [language, setLanguage] = useState('en-IN');
  const [voiceState, setVoiceState] = useState('idle');
  const [transcript, setTranscript] = useState('');
  const [interpretation, setInterpretation] = useState(null);
  const [notice, setNotice] = useState('Ready for a voice command or manual entry.');
  const [command, setCommand] = useState('');
  const [manualItem, setManualItem] = useState('');
  const [manualQty, setManualQty] = useState(1);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(store)), [store]);
  const update = fn => setStore(old => fn(old));
  const addItem = (item, quantity=1, unit='', source='manual') => {
    const clean = item?.trim().toLowerCase(); if (!clean) return setNotice('Please enter an item first.');
    const existing = store.list.find(x => x.name === clean && !x.purchased);
    update(s => ({ ...s, list: existing ? s.list.map(x => x.id === existing.id ? {...x, quantity: x.quantity + Number(quantity)} : x) : [...s.list, { id:id(), name:clean, quantity:Number(quantity)||1, unit, category:categoryFor(clean), addedAt:Date.now(), purchased:false }]}));
    setNotice(`✓ Added ${quantity} ${unit} ${title(clean)}.`); setManualItem('');
  };
  const removeItem = item => { const clean = item?.toLowerCase(); const found = store.list.some(x=>x.name.includes(clean) && !x.purchased); if (!found) return setNotice(`I couldn't find “${item}” on the active list.`); update(s=>({...s,list:s.list.filter(x=>!(x.name.includes(clean)&&!x.purchased))})); setNotice(`✓ Removed ${title(item)}.`); };
  const searchCatalog = (q, parsed={}) => { const query=(q||parsed.item||'').toLowerCase(); if (!query) { setSearchResults([]); return setNotice('Say or type a product to search for.'); } const result=catalog.filter(p => (!query || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query)) && (!parsed.attribute || p.attributes.includes(parsed.attribute)) && (!parsed.brand || p.brand.toLowerCase().includes(parsed.brand)) && (!parsed.minPrice || p.price>=parsed.minPrice) && (!parsed.maxPrice || p.price<=parsed.maxPrice) && (!parsed.size || p.size.toLowerCase().includes(parsed.size))); setSearchResults(result); setNotice(result.length ? `${result.length} matching catalog product${result.length===1?'':'s'} found.` : 'No catalog item matched. Try a substitute below.'); };
  const execute = (text) => { const parsed=parseCommand(text, language); setTranscript(text); setInterpretation(parsed); setVoiceState('processing');
    if (!parsed.item && !['CLEAR','SHOW'].includes(parsed.intent)) { setVoiceState('error'); return setNotice(parsed.error || 'I could not identify a shopping item.'); }
    if (parsed.intent==='ADD') addItem(parsed.item, parsed.quantity, parsed.unit, 'voice');
    else if (parsed.intent==='REMOVE') removeItem(parsed.item);
    else if (parsed.intent==='UPDATE') { let found=false; update(s=>({...s,list:s.list.map(x=>{if(x.name.includes(parsed.item)&&!x.purchased){found=true; return {...x,quantity:parsed.quantity,unit:parsed.unit||x.unit};}return x;})})); setNotice(found?`✓ Updated ${title(parsed.item)} to ${parsed.quantity} ${parsed.unit||''}.`:`I couldn't find ${parsed.item} to update.`); }
    else if (parsed.intent==='PURCHASE') { let found=false; update(s=>{const done=s.list.filter(x=>x.name.includes(parsed.item)&&!x.purchased).map(x=>({...x,purchased:true,purchasedAt:Date.now()})); found=done.length>0; return {...s,list:s.list.map(x=>x.name.includes(parsed.item)?{...x,purchased:true,purchasedAt:Date.now()}:x),history:[...s.history,...done]};}); setNotice(found?`✓ Marked ${title(parsed.item)} as purchased.`:`I couldn't find ${parsed.item} to mark purchased.`); }
    else if (parsed.intent==='SEARCH') searchCatalog(parsed.item, parsed);
    else if (parsed.intent==='CLEAR') { update(s=>({...s,list:[]})); setNotice('✓ Cleared the shopping list.'); }
    else if (parsed.intent==='SHOW') setNotice(`Your list has ${store.list.filter(x=>!x.purchased).length} active item(s).`);
    else { setVoiceState('error'); return setNotice('I understood the words but not the action. Try “Add milk” or “Find apples”.'); }
    setVoiceState('success'); setTimeout(()=>setVoiceState('idle'), 1200);
  };
  const listen = () => { const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SpeechRecognition) return setNotice('Speech recognition is not supported here. Use Chrome or Edge, or type a command below.'); const rec=new SpeechRecognition(); rec.lang=language; rec.interimResults=false; rec.maxAlternatives=1; setVoiceState('listening'); setNotice('Listening… speak your shopping command.'); rec.onresult=e=>execute(e.results[0][0].transcript); rec.onerror=e=>{setVoiceState('error'); setNotice(e.error==='not-allowed'?'Microphone permission was denied. Allow microphone access and try again.':`Voice input failed: ${e.error}. You can type the command instead.`)}; rec.onend=()=>setVoiceState(s=>s==='listening'?'idle':s); rec.start(); };
  const active=store.list.filter(x=>!x.purchased), purchased=store.list.filter(x=>x.purchased);
  const recommendations=useMemo(()=>{ const counts={}; store.history.forEach(x=>counts[x.name]=(counts[x.name]||0)+1); return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([name,n])=>({name,reason:`Purchased ${n} time${n>1?'s':''}` }));},[store.history]);
  const grouped=active.reduce((a,x)=>((a[x.category]??=[]).push(x),a),{});
  return <main><header><div><p className="eyebrow">VOICE-FIRST • LOCAL & PRIVATE</p><h1>Cart<span>Speak</span></h1><p className="sub">Your smart shopping companion</p></div><label className="language">Language<select value={language} onChange={e=>setLanguage(e.target.value)}>{Object.entries(LANGUAGES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></header>
  <section className="hero"><button className={`mic ${voiceState}`} onClick={listen} disabled={voiceState==='listening'||voiceState==='processing'} aria-label="Start voice command"><span>🎙</span></button><div><p className="state">{voiceState==='listening'?'Listening…':voiceState==='processing'?'Processing…':voiceState==='success'?'Command completed':voiceState==='error'?'Try again':'Tap to speak'}</p><p className="notice">{notice}</p></div></section>
  <section className="command"><input value={command} onChange={e=>setCommand(e.target.value)} onKeyDown={e=>e.key==='Enter'&&execute(command)} placeholder="Or type: Add 2 bottles of water" aria-label="Type a voice command"/><button onClick={()=>execute(command)}>Run command</button></section>
  {(transcript||interpretation)&&<section className="feedback"><div><small>RECOGNIZED</small><strong>“{transcript}”</strong></div><div><small>INTERPRETED</small><strong>{interpretation?.intent||'—'} {interpretation?.item?`→ ${title(interpretation.item)}`:''} {interpretation?.quantity?` · ${interpretation.quantity} ${interpretation.unit||''}`:''}</strong></div></section>}
  <section className="manual"><h2>Quick add</h2><input value={manualItem} onChange={e=>setManualItem(e.target.value)} placeholder="Item name" aria-label="Item name"/><input type="number" min="1" value={manualQty} onChange={e=>setManualQty(e.target.value)} aria-label="Quantity"/><button onClick={()=>addItem(manualItem,manualQty)}>Add to list</button></section>
  <div className="grid"><section className="card list"><div className="cardhead"><h2>Shopping list <em>{active.length}</em></h2><button className="quiet" onClick={()=>execute('clear list')}>Clear</button></div>{active.length===0?<p className="empty">Your list is clear. Say “Add milk” to begin.</p>:Object.entries(grouped).map(([cat,items])=><div className="group" key={cat}><h3>{cat}</h3>{items.map(x=><article className="item" key={x.id}><button className="check" onClick={()=>execute(`mark ${x.name} as purchased`)} aria-label={`Mark ${x.name} purchased`}>○</button><span><b>{title(x.name)}</b><small>{x.quantity} {x.unit||'item'}{x.quantity>1&&!x.unit?'s':''}</small></span><button className="low" onClick={()=>update(s=>({...s,low:s.low.includes(x.name)?s.low.filter(n=>n!==x.name):[...s.low,x.name]}))}>{store.low.includes(x.name)?'Low ✓':'Running low'}</button><button className="delete" onClick={()=>removeItem(x.name)} aria-label={`Remove ${x.name}`}>×</button></article>)}</div>)}</section>
  <aside><section className="card"><h2>Smart suggestions</h2>{store.low.map(n=><Suggestion key={'l'+n} name={n} reason="You marked this as running low" onAdd={()=>addItem(n)}/>)}{recommendations.map(r=><Suggestion key={r.name} {...r} onAdd={()=>addItem(r.name)}/>)}{seasonalItems().slice(0,3).map(n=><Suggestion key={'s'+n} name={n} reason="In season this month" onAdd={()=>addItem(n)}/>)}{!store.low.length&&!recommendations.length&&<p className="empty">Purchase items or mark one low to personalize suggestions.</p>}</section><section className="card"><h2>Purchased history</h2>{purchased.slice(-4).reverse().map(x=><p className="history" key={x.id}>✓ {title(x.name)}</p>)}{!purchased.length&&<p className="empty">Completed items will appear here.</p>}</section></aside></div>
  <section className="search card"><div className="cardhead"><div><h2>Product search</h2><p>Searches the local sample catalog · Prices in INR</p></div></div><div className="searchbar"><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&searchCatalog(search)} placeholder="Find organic apples or toothpaste under ₹300" aria-label="Search products"/><button onClick={()=>searchCatalog(search)}>Search</button></div>{searchResults.length>0&&<div className="products">{searchResults.map(p=><article key={p.id} className="product"><span className="producticon">{p.icon}</span><div><b>{p.name}</b><small>{p.brand} · {p.size} · {p.category}</small>{p.sale&&<i>Sample deal</i>}</div><strong>₹{p.price}</strong><button onClick={()=>addItem(p.name)}>Add</button></article>)}</div>}{search && !searchResults.length && <div className="substitutes">Alternatives: {substitutesFor(search).map(n=><button key={n} onClick={()=>searchCatalog(n)}>{title(n)}</button>)}</div>}</section>
  <footer>Sample sale data is from this local catalog, not live supermarket data. Your shopping data is stored only in this browser.</footer></main>;
}
function Suggestion({name,reason,onAdd}) { return <div className="suggestion"><span>✦</span><div><b>{title(name)}</b><small>{reason}</small></div><button onClick={onAdd}>+ Add</button></div> }
createRoot(document.getElementById('root')).render(<App/>);
