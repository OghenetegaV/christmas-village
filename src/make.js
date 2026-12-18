// The maker: email gate → editor with live preview → publish → share.
import { registerLead, uploadPhoto, uploadVoice, createVillage, updateVillage, isDemo } from './backend.js';
import { STOP_NAMES } from './personal.js';
import { initAnalytics, track } from './analytics.js';

initAnalytics();
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const QS = new URLSearchParams(location.search);
const SOURCE = QS.get('utm_source') || (QS.get('ref') ? 'village:' + QS.get('ref') : document.referrer ? new URL(document.referrer).hostname : 'direct');
const K = { lead: 'hb-lead', draft: 'hb-draft', pub: 'hb-published' };
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let draft = load(K.draft) || { to: '', from: '', title: '', message: '', shoutouts: Array.from({ length: 10 }, () => ({ title: '', text: '' })), photos: [] };
let lead = load(K.lead);

// ------------------------------------------------------------ landing film
// The still picture is always there underneath; the film fades in over it only once it is really playing.
// Phones get a lighter portrait cut. Muted + playsinline lets iPhones and Android autoplay; if the phone still
// refuses (Low Power Mode, data saver), we try again on the first touch or scroll.
(() => {
  const v = $('#film'); if (!v) return;
  v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
  v.src = matchMedia('(max-width: 760px)').matches ? '/make/film-m.mp4' : '/make/film.mp4';
  const go = () => { if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } };
  v.addEventListener('playing', () => v.classList.add('on'));
  v.addEventListener('canplay', go);
  go();
  const kick = () => { go(); if (!v.paused) ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(e => removeEventListener(e, kick)); };
  ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(e => addEventListener(e, kick, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
})();

// ------------------------------------------------------------ landing + gate
// landing: one button
$$('[data-start]').forEach(b => b.onclick = () => { track('make_start_click', { returning: !!lead }); lead ? openEditor() : openGate(); });
$$('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').hidden = true);
function openGate() { $('#gate').hidden = false; $('#gateForm [name=name]').focus(); }
$('#gateForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'One moment…'; $('#gateErr').textContent = '';
  try {
    const id = await registerLead({ email: f.get('email').trim(), name: f.get('name').trim(), consent: !!f.get('consent'), source: SOURCE });
    lead = { id, name: f.get('name').trim() }; save(K.lead, lead);
    if (!draft.from) draft.from = lead.name;
    track('lead_captured', { source: SOURCE });     // no email sent to analytics
    $('#gate').hidden = true; openEditor();
  } catch (err) {
    $('#gateErr').textContent = /email/i.test(err.message) ? 'That email doesn\'t look right. Mind checking it?' : 'Something went wrong. Please try again.';
  } finally { btn.disabled = false; btn.textContent = 'Start building →'; }
});

// ------------------------------------------------------------ editor
const IDEAS = {
  'Shout-out': ['Shout-out to you!', 'You carried so many people this year, me included.'],
  'Prayer': ['My prayer for you', 'May this new year bring you peace, good health and doors no one can shut.'],
  'Quote': ['"Joy is the simplest form of gratitude."', '— Karl Barth'],
  'Memory': ['Remember when…', 'That day we laughed until we couldn\'t breathe? Still my favourite.'],
  'Wish': ['I wish you…', 'Rest, wins you can feel, and people who love you loudly.'],
};
function buildShouts() {
  $('#shouts').innerHTML = STOP_NAMES.map((n, i) => `
    <div class="shout${i === 0 ? ' on' : ''}" data-i="${i}">
      <div class="stop"><b>Stop ${i + 1} · ${n}</b></div>
      <div class="chips">${Object.keys(IDEAS).map(k => `<button type="button" class="chip" data-idea="${k}">${k}</button>`).join('')}</div>
      <input data-s="title" maxlength="60" placeholder="Title (e.g. Shout-out to Mum!)" />
      <textarea data-s="text" maxlength="180" rows="2" placeholder="A line or two…"></textarea>
    </div>`).join('');
}
function fill() {
  $$('[data-f]').forEach(el => el.value = draft[el.dataset.f] || '');
  $$('.shout').forEach(c => { const s = draft.shoutouts[+c.dataset.i] || {}; c.querySelector('[data-s=title]').value = s.title || ''; c.querySelector('[data-s=text]').value = s.text || ''; });
  renderThumbs(); renderVoice();
}
let opened = false;
function openEditor() {
  $('#landing').hidden = true; $('#editor').hidden = false;
  if (!opened) { opened = true; buildShouts(); fill(); track('editor_open', { returning: !!load(K.pub) }); goStep(0, true); showShout(0); }
  const pub = load(K.pub); if (pub) { $('#publish').textContent = 'Update my village 🎁'; $('#pubNote').textContent = 'Changes go live on the same link.'; }
}
if (QS.has('edit') && lead) queueMicrotask(openEditor);   // after the wizard below is set up

// ------------------------------------------------------------ the card wizard
const cards = $$('.wcard'), stepLis = $$('#stepper li');
let step = 0, shoutAt = 0;
const filled = i => i === 0 ? !!(draft.to.trim() && draft.from.trim())
  : i === 1 ? draft.photos.length > 0
  : i === 2 ? draft.shoutouts.some(s => ((s.title || '') + (s.text || '')).trim())
  : i === 3 ? !!draft.voice
  : !!((draft.title || '') + (draft.message || '')).trim();
function goStep(n, quiet) {
  step = Math.max(0, Math.min(cards.length - 1, n));
  cards.forEach((c, k) => c.dataset.pos = k < step ? 'past' : k === step ? 'now' : k - step <= 2 ? String(k - step) : 'far');
  stepLis.forEach((li, k) => { li.classList.toggle('now', k === step); li.classList.toggle('done', k < step || (k !== step && filled(k))); });
  const left = cards.length - step - 1;
  $('#stepsLeft').textContent = left ? `Step ${step + 1} of ${cards.length} · ${left} ${left === 1 ? 'step' : 'steps'} left` : 'Last step. Almost there!';
  refreshSkip(); fitDeck();
  post({ type: 'goto', stop: step === 2 ? shoutAt : +cards[step].dataset.goto });
  if (quiet) return;
  $('#editor .wiz').scrollTo({ top: 0, behavior: 'smooth' }); track('editor_step', { step: step + 1 });
  if (matchMedia('(hover: hover)').matches) setTimeout(() => cards[step].querySelector('input:not([type=file]), textarea')?.focus({ preventScroll: true }), 950);
}
// cards waiting behind take the front card's height, so the deck reads as a neat stack
const fitDeck = () => $('#stage').style.setProperty('--h', cards[step].offsetHeight + 'px');
new ResizeObserver(fitDeck).observe($('#stage'));
cards.forEach(c => new ResizeObserver(() => { if (c.dataset.pos === 'now') fitDeck(); }).observe(c));
function refreshSkip() {
  cards.forEach((c, k) => { const b = c.querySelector('.next[data-skip]'); if (!b) return; const empty = !filled(k); b.textContent = empty ? 'Skip' : 'Next'; b.classList.toggle('skip', empty); });
  stepLis.forEach((li, k) => li.classList.toggle('done', k < step || (k !== step && filled(k))));
}
function nextStep() {
  if (step === 0 && !filled(0)) {
    const c = cards[0]; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
    (draft.to.trim() ? c.querySelector('[data-f=from]') : c.querySelector('[data-f=to]')).focus(); return;
  }
  goStep(step + 1);
}
$('#stage').addEventListener('click', e => { if (e.target.closest('.next')) nextStep(); else if (e.target.closest('.back')) goStep(step - 1); });
$('#stepper').addEventListener('click', e => { const b = e.target.closest('[data-jump]'); if (b) goStep(+b.dataset.jump); });
$('#stage').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'file') return;
  e.preventDefault(); const ins = [...cards[step].querySelectorAll('input[data-f]')], k = ins.indexOf(e.target);
  if (k > -1 && k < ins.length - 1) ins[k + 1].focus(); else if (step < cards.length - 1) nextStep();
});
// messages: one stop at a time
function showShout(i) {
  shoutAt = Math.max(0, Math.min(STOP_NAMES.length - 1, i));
  $$('.shout').forEach(c => c.classList.toggle('on', +c.dataset.i === shoutAt));
  $('#shWhere').textContent = `Stop ${shoutAt + 1} of ${STOP_NAMES.length} · ${STOP_NAMES[shoutAt]}`;
  $('#shPrev').disabled = shoutAt === 0; $('#shNext').disabled = shoutAt === STOP_NAMES.length - 1;
  if (step === 2) post({ type: 'goto', stop: shoutAt });
}
$('#shPrev').onclick = () => showShout(shoutAt - 1);
$('#shNext').onclick = () => showShout(shoutAt + 1);

// typing → save draft + update preview
let saveT;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f) draft[t.dataset.f] = t.value;
  if (t.dataset.s) { const i = +t.closest('.shout').dataset.i; draft.shoutouts[i][t.dataset.s] = t.value; }
  if (!t.dataset.f && !t.dataset.s) return;
  changed();
});
function changed() {
  refreshSkip();
  $('#saved').textContent = 'Saving…'; clearTimeout(saveT);
  saveT = setTimeout(() => { try { save(K.draft, draft); $('#saved').textContent = 'Draft saved'; } catch { $('#saved').textContent = 'Draft too big to save locally'; } }, 400);
  sendPreview();
}
// chips drop in an idea when the card is empty
document.addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  const card = c.closest('.shout'), i = +card.dataset.i, [ti, tx] = IDEAS[c.dataset.idea];
  const tIn = card.querySelector('[data-s=title]'), xIn = card.querySelector('[data-s=text]');
  if (!tIn.value && !xIn.value) { tIn.value = ti; xIn.value = tx; draft.shoutouts[i] = { title: ti, text: tx }; changed(); }
  else { tIn.placeholder = ti; xIn.placeholder = tx; }
  tIn.focus(); tIn.select();
});
// focusing a field flies the preview camera to that stop
document.addEventListener('focusin', e => {
  const card = e.target.closest('.shout'); const step = e.target.closest('[data-goto]');
  const stop = card ? +card.dataset.i : step ? +step.dataset.goto : null;
  if (stop !== null) post({ type: 'goto', stop });
});

// ------------------------------------------------------------ drag the divider to resize form / preview
(() => {
  const ed = $('#editor'), sp = $('#splitter'); if (!sp) return;
  const KEY = 'hb-split', MIN_L = 340, MIN_R = 360;
  const set = px => { const max = ed.clientWidth - MIN_R - 14; px = Math.round(Math.max(MIN_L, Math.min(max, px))); ed.style.setProperty('--lw', px + 'px'); return px; };
  try { const v = +localStorage.getItem(KEY); if (v) requestAnimationFrame(() => set(v)); } catch {}
  let drag = false;
  sp.addEventListener('pointerdown', e => { drag = true; sp.setPointerCapture(e.pointerId); ed.classList.add('resizing'); });
  sp.addEventListener('pointermove', e => { if (drag) set(e.clientX - ed.getBoundingClientRect().left); });
  const end = () => { if (!drag) return; drag = false; ed.classList.remove('resizing'); try { localStorage.setItem(KEY, parseInt(getComputedStyle(ed).getPropertyValue('--lw'))); } catch {} };
  sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', end);
  sp.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
    const cur = $('.wiz').getBoundingClientRect().width; try { localStorage.setItem(KEY, set(cur + (e.key === 'ArrowLeft' ? -40 : 40))); } catch {} });
  sp.addEventListener('dblclick', () => { ed.style.removeProperty('--lw'); try { localStorage.removeItem(KEY); } catch {} });
})();

// ------------------------------------------------------------ preview iframe
const frame = $('#preview');
let previewReady = false, pvT;
addEventListener('message', e => { if (e.origin === location.origin && e.data?.type === 'preview-ready') { previewReady = true; sendPreview(true); } });
function post(m) { if (previewReady) frame.contentWindow.postMessage(m, location.origin); }
function sendPreview(now) { clearTimeout(pvT); pvT = setTimeout(() => post({ type: 'draft', data: draft }), now ? 0 : 250); }
$('#pvToggle').onclick = () => { const w = $('.previewwrap'); w.classList.toggle('open'); $('#pvToggle').textContent = w.classList.contains('open') ? 'Edit' : 'Preview'; };

// ------------------------------------------------------------ photos
const drop = $('#drop');
$('#files').onchange = e => addFiles(e.target.files);
['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
async function addFiles(files) {
  for (const f of [...files]) {
    if (draft.photos.length >= 8) { toast('That\'s 8 photos, the most a village can hold 🎄'); break; }
    try { draft.photos.push(await compress(f)); renderThumbs(); changed(); }
    catch { toast(`Couldn't read ${f.name}. Try a JPG or PNG.`); }
  }
  track('photo_added', { count: draft.photos.length });
  post({ type: 'goto', stop: 3 }); $('#files').value = '';
}
async function compress(file, max = 1280) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}
function renderThumbs() {
  $('#thumbs').innerHTML = draft.photos.map((p, i) => `<div class="thumb" style="background-image:url('${p}')"><button type="button" data-rm="${i}" aria-label="Remove photo">×</button></div>`).join('');
  $$('[data-rm]').forEach(b => b.onclick = () => { draft.photos.splice(+b.dataset.rm, 1); renderThumbs(); changed(); });
}

// ------------------------------------------------------------ voice message (optional)
const VOICE_MAX_S = 60, VOICE_MAX_BYTES = 6 * 1024 * 1024;
let rec, recStream, recChunks = [], recTimer, recStart = 0;
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function setRecUI(on) {
  $('#recBtn').classList.toggle('on', on);
  $('#recBtn span').textContent = on ? 'Stop' : 'Record';
  if (!on) $('#recTime').textContent = `0:00 / ${fmt(VOICE_MAX_S)}`;
}
$('#recBtn').onclick = async () => {
  if (rec?.state === 'recording') { rec.stop(); return; }
  if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) { toast('This browser can\'t record. Upload a voice note instead.'); return; }
  try { recStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch { toast('We couldn\'t reach your microphone. Allow it in your browser, or upload a file instead.'); return; }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported?.(t));
  rec = new MediaRecorder(recStream, type ? { mimeType: type, audioBitsPerSecond: 64000 } : undefined);
  recChunks = [];
  rec.ondataavailable = e => e.data.size && recChunks.push(e.data);
  rec.onstop = () => {
    recStream.getTracks().forEach(t => t.stop()); clearInterval(recTimer); setRecUI(false);
    if (Date.now() - recStart < 800) { toast('That was very short. Press Record and speak, then press Stop.'); return; }
    setVoice(new Blob(recChunks, { type: (rec.mimeType || 'audio/webm').split(';')[0] }), 'record');
  };
  rec.start(250); recStart = Date.now(); setRecUI(true); post({ type: 'goto', stop: 10 });
  recTimer = setInterval(() => {
    const s = (Date.now() - recStart) / 1000; $('#recTime').textContent = `${fmt(s)} / ${fmt(VOICE_MAX_S)}`;
    if (s >= VOICE_MAX_S && rec.state === 'recording') rec.stop();
  }, 200);
};
$('#voiceFile').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!f.type.startsWith('audio/')) return toast('That doesn\'t look like an audio file.');
  if (f.size > VOICE_MAX_BYTES) return toast('That file is over 6 MB. Try a shorter clip (about a minute).');
  setVoice(f, 'upload');
};
async function setVoice(blob, via) {
  draft.voice = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  renderVoice(); changed(); track('voice_added', { via, kb: Math.round(blob.size / 1024) });
  toast('Voice message added. It plays at the end of the village.');
}
function renderVoice() {
  const has = !!draft.voice;
  $('#voice').hidden = has; $('#voiceDone').hidden = !has;
  if (has && $('#voicePlay').src !== draft.voice) $('#voicePlay').src = draft.voice;
}
$('#voiceRm').onclick = () => { draft.voice = ''; $('#voicePlay').removeAttribute('src'); renderVoice(); changed(); };

// ------------------------------------------------------------ publish + share
$('#publish').onclick = async () => {
  if (!draft.to.trim() || !draft.from.trim()) { toast('Tell us who it\'s for and who it\'s from first 🙂'); goStep(0); return; }
  if (!lead) return openGate();
  const btn = $('#publish'); btn.disabled = true;
  try {
    const folder = (lead.id || 'x').slice(0, 8) + '-' + Date.now().toString(36);
    let done = 0;
    for (let i = 0; i < draft.photos.length; i++) {
      if (!draft.photos[i].startsWith('data:')) continue;
      btn.textContent = `Wrapping photos… ${++done}`;
      const blob = await (await fetch(draft.photos[i])).blob();
      draft.photos[i] = await uploadPhoto(blob, folder);
    }
    if (draft.voice?.startsWith('data:')) {
      btn.textContent = 'Wrapping your voice message…';
      draft.voice = await uploadVoice(await (await fetch(draft.voice)).blob(), folder);
    }
    save(K.draft, draft);
    btn.textContent = 'Building your village…';
    const data = { v: 1, to: draft.to.trim(), from: draft.from.trim(), title: draft.title.trim(), message: draft.message.trim(), photos: draft.photos, voice: draft.voice || '', shoutouts: draft.shoutouts.map(s => ({ title: s.title.trim(), text: s.text.trim() })) };
    let pub = load(K.pub), isUpdate = false;
    if (pub && await updateVillage(pub.slug, pub.edit_token, data)) isUpdate = true;
    else { pub = await createVillage(lead.id, `${data.to}-from-${data.from}`, data); save(K.pub, pub); }
    track('village_published', { is_update: isUpdate, photo_count: data.photos.length, shoutouts: data.shoutouts.filter(s => s.title || s.text).length, demo: isDemo });
    showShare(pub.slug, data.to);
    $('#publish').textContent = 'Update my village 🎁'; $('#pubNote').textContent = 'Changes go live on the same link.';
  } catch (err) {
    console.error(err); toast('Couldn\'t publish just now. Please try again.');
    btn.textContent = load(K.pub) ? 'Update my village 🎁' : 'Publish my village 🎁';
  } finally { btn.disabled = false; }
};
function showShare(slug, to) {
  const link = `${location.origin}/v/${slug}`;
  $('#shareTo').textContent = to; $('#shareLink').value = link; $('#shOpen').href = link;
  $('#shWa').href = `https://wa.me/?text=${encodeURIComponent(`${to}, I made something for you 🎄✨ Open it with your sound on: ${link}`)}`;
  $('#shX').href = `https://x.com/intent/post?text=${encodeURIComponent(`I made a little Christmas village for ${to} 🎄 Make one for someone you love:`)}&url=${encodeURIComponent(location.origin + '/make.html')}`;
  $('#share').hidden = false;
}
$('#copy').onclick = async () => { await navigator.clipboard.writeText($('#shareLink').value).catch(() => { }); toast('Link copied ✨'); track('share_click', { channel: 'copy' }); };
[['#shWa', 'whatsapp'], ['#shX', 'x'], ['#shOpen', 'open']].forEach(([s, c]) => $(s).addEventListener('click', () => track('share_click', { channel: c })));

let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }
if (isDemo) console.info('Hollybrook maker is in DEMO mode: villages are saved in this browser only. Add Supabase keys in src/backend.js.');

// ---- contact the developer pop-up
document.addEventListener('click', e => {
  const open = e.target.closest?.('[data-devopen]'), close = e.target.closest?.('[data-devclose]'), dev = document.getElementById('dev');
  if (!dev) return;
  if (open) { e.preventDefault(); dev.hidden = false; track('dev_contact_open', { from: open.dataset.devopen }); }
  else if (close || e.target === dev) dev.hidden = true;
  const row = e.target.closest?.('[data-dev]'); if (row) track('contact_click', { method: row.dataset.dev, location: 'dev_popup' });
});
addEventListener('keydown', e => { if (e.key === 'Escape') { const dev = document.getElementById('dev'); if (dev) dev.hidden = true; } });
