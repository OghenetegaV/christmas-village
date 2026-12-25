// Google Analytics 4 (+ optional Microsoft Clarity) with Consent Mode v2.
// Fill in the IDs below. Nothing loads while an ID is empty.
export const ANALYTICS = {
  ga4: 'G-0PMX6M1LVR',        // e.g. 'G-ABC123XYZ9'  (GA4 → Admin → Data streams → Web → Measurement ID)
  clarity: '',    // optional, e.g. 'abcd1234ef' (clarity.microsoft.com → Settings → Project ID)
};

const debug = new URLSearchParams(location.search).has('debug_ga');
const CONSENT_KEY = 'hollybrook-consent';
let ready = false;

function loadScript(src) { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

export function initAnalytics() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  const saved = localStorage.getItem(CONSENT_KEY);
  // Consent Mode v2: until the visitor answers, GA only gets cookieless, anonymous pings.
  gtag('consent', 'default', {
    analytics_storage: saved === 'granted' ? 'granted' : 'denied',
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    wait_for_update: 500,
  });
  if (ANALYTICS.ga4) {
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.ga4}`);
    gtag('js', new Date());
    gtag('config', ANALYTICS.ga4, {
      debug_mode: debug,
      page_title: document.title,
      site_version: document.body.dataset.version || 'toy',
    });
    ready = true;
  }
  if (ANALYTICS.clarity && saved === 'granted') loadClarity();
  if (!saved && (ANALYTICS.ga4 || ANALYTICS.clarity)) showConsent();
}

function loadClarity() {
  if (window.clarity) return;
  (function (c, l, a, r, i) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    const t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; l.head.appendChild(t);
  })(window, document, 'clarity', 'script', ANALYTICS.clarity);
}

function showConsent() {
  const el = document.createElement('div'); el.id = 'consent';
  el.innerHTML = `<p>🍪 I use cookies to see how people enjoy the village. No ads, no selling data.</p>
    <div><button data-c="denied" class="btn ghost small">No thanks</button><button data-c="granted" class="btn gold small">Okay</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const c = e.target.dataset?.c; if (!c) return;
    localStorage.setItem(CONSENT_KEY, c);
    gtag('consent', 'update', { analytics_storage: c });
    if (c === 'granted' && ANALYTICS.clarity) loadClarity();
    track('consent_choice', { choice: c });
    el.remove();
  });
}

/** Send a GA4 event (no-op without an ID). Never pass personal data here. */
export function track(name, params = {}) {
  if (debug) console.log('[ga] ' + name + ' ' + JSON.stringify(params));
  if (!ready) return;
  gtag('event', name, params);
  if (window.clarity) window.clarity('event', name);
}
