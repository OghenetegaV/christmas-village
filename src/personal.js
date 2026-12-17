// Turns the village into someone's personal greeting: their words on every stop, their photos, their name.
export const STOP_NAMES = ['The Christmas Express', 'Main Street', 'Into the Square', 'The Big Tree', 'The Star', 'Christmas Market', 'Sled Hill', 'Frozen Lake', 'The Workshop', 'Reindeer Stables'];

export function defaults(d = {}) {
  const to = d.to || 'you', from = d.from || 'me';
  const pics = (d.photos || []).length > 0;
  return [
    { title: `Welcome, ${to}.`, text: `This whole village was made just for you, by ${from}.` },
    { title: 'Every window is lit for you.', text: 'Take your time. Nobody is in a hurry tonight.' },
    { title: 'Thank you for this year.', text: `For every laugh, every call, every time you showed up.` },
    { title: 'The tallest tree in town.', text: pics ? 'Look closely. Those ornaments are our memories.' : 'Every light on it is a reason I\'m grateful for you.' },
    { title: 'Make a wish on the star.', text: 'Type it below and watch it float over the village.' },
    { title: 'Handmade, with love.', text: pics ? 'A few of my favourite moments from this year.' : 'Like everything that matters, it took time.' },
    { title: 'Hold on tight.', text: 'This year was a ride. Glad we took it together.' },
    { title: 'Glide into the new year.', text: 'Slow down for a second. You made it through another one.' },
    { title: 'Where the magic gets made.', text: 'Some people make ordinary days feel special. You\'re one of them.' },
    { title: 'Almost there…', text: 'One last stop. Keep scrolling.' },
  ];
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lines = s => esc(s).replace(/\n/g, '<br>');

export function applyText(d, CREATOR) {
  const $ = s => document.querySelector(s);
  const def = defaults(d), shout = d.shoutouts || [];
  document.querySelectorAll('#headlines article').forEach((a, i) => {
    const s = shout[i] || {}, title = (s.title || '').trim() || def[i].title, text = (s.text || '').trim() || (s.title ? '' : def[i].text);
    a.querySelector('.kicker').textContent = `Stop ${String(i + 1).padStart(2, '0')} · ${STOP_NAMES[i]}`;
    a.querySelector('h2').innerHTML = lines(title);
    a.querySelector('p:not(.kicker)').innerHTML = lines(text);
  });
  const to = d.to || 'you', from = d.from || 'Someone who loves you';
  document.title = `For ${to} · a Christmas village from ${from}`;
  // loader
  $('#loader .eyebrow').textContent = 'A Christmas village made for';
  $('#loader h1').textContent = to;
  $('#loader .sub').innerHTML = `From <em>${esc(from)}</em>, with love. Turn your sound on.`;
  // nav
  const mono = $('.brand .mono'); if (mono) mono.textContent = (to[0] || '♥').toUpperCase();
  $('.brand > span:last-child').innerHTML = `For ${esc(to)}<small>From ${esc(from)}</small>`;
  const hire = $('#hireTop'); hire.textContent = 'Make your own'; hire.href = CREATOR.make; hire.removeAttribute('target');
  // finale
  $('#finale .kicker').textContent = `To ${to}, from ${from}`;
  $('#finale h2').innerHTML = d.title ? lines(d.title) : `Merry Christmas,<br><em>${esc(to)}.</em>`;
  $('#finale .line').innerHTML = lines(d.message || 'I hope this year brings you everything you\'ve been praying for.');
  $('#finale .sig').textContent = `— ${from}`;
  const ctas = $('#finale .ctas');
  const voiceBtn = d.voice ? `<button type="button" class="btn ghost voicebtn" id="voiceBtn"><span class="vi">▶</span> Hear ${esc(from)}'s voice message</button>` : '';
  ctas.innerHTML = `${voiceBtn}<a class="btn gold" href="${CREATOR.make}">Make one for someone you love</a>`;
  $('#finale .tiny').innerHTML = `<button type="button" class="devlink" data-devopen="finale">Contact the developer</button>`;
  // wish bar talks to the recipient
  const w = $('#wishbar input[name=wish]'); if (w) w.placeholder = `Send ${to} a wish…`;
}
