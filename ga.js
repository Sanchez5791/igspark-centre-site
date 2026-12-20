(function () {
  try { if (window.top !== window.self) return; } catch (_) { return; }

  var GA_ID = 'G-BR8ZX96245'; // 1-line swap if a dedicated GA4 stream is created later
  var SITE_BRAND = 'igsparkcentre';
  var ALERT_URL = 'https://scisparklab.com/api/site-alert';
  var VISIT_KEY = 'igspark_v_map';
  var VISIT_COUNT_KEY = 'igspark_v_cnt';
  var VISIT_WINDOW_MS = 90 * 1000;
  var MAX_SESSION_VISITS = 25;
  var ANON_VID_KEY = 'igspark_anon_vid';
  var ANON_DAY_KEY = 'igspark_anon_day';
  var ANON_VC_KEY = 'igspark_anon_vc';
  var ANON_KR_KEY = 'igspark_anon_kr';
  var OWNER_MUTE_KEY = 'igspark_owner_mute_v1';
  var OWNER_ACTIVATION_FORMAT = /^v2\.act\.[a-z0-9.-]{70,185}$/;
  var OWNER_SESSION_FORMAT = /^v2\.ses\.[a-z0-9.-]{70,185}$/;
  var WATCHED_CODES = { pricing: 1, lessons: 1, demo: 1, 'level-demo': 1, signin: 1, login: 1, signup: 1, schools: 1, 'school-inquiry': 1, contact: 1 };
  var uach = { platform: (navigator.userAgentData && typeof navigator.userAgentData.platform === 'string') ? navigator.userAgentData.platform : '', model: '', loaded: false };
  var ua = navigator.userAgent || '';
  if (navigator.webdriver === true || /HeadlessChrome|Lighthouse|bot|crawl|spider/i.test(ua)) return;

  function safeText(value, limit) {
    if (typeof value !== 'string') return '';
    try { value = decodeURIComponent(value); } catch (_) {}
    value = value.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '').split(/[?#]/, 1)[0].trim();
    return /@|\d{8,}|(?:\d[ .()-]?){7}\d/.test(value) ? '[redacted]' : value.slice(0, limit);
  }

  function pathForAlert() {
    return safeText(window.location.pathname, 80) || '/';
  }

  function referrerHost() {
    try {
      var host = new URL(document.referrer).hostname;
      return /^[a-z0-9.-]{1,64}$/i.test(host) ? safeText(host, 64) : '';
    } catch (_) {
      return '';
    }
  }

  function deviceType() {
    if (/ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return 'tablet';
    return /mobile|iphone|ipod/i.test(ua) ? 'mobile' : 'desktop';
  }

  function screenSize() {
    try {
      var s = window.screen;
      if (s && s.width >= 200 && s.height >= 200) return Math.round(s.width) + 'x' + Math.round(s.height);
    } catch (_) {}
    return '';
  }

  function clientLang() {
    try {
      var l = String(navigator.language || '').trim();
      return /^[a-z]{2}(?:-[a-z]{2})?$/i.test(l) ? l : '';
    } catch (_) { return ''; }
  }

  function clientTz() {
    try {
      var z = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return z.length <= 40 && /^[A-Za-z0-9_+-]{1,20}\/[A-Za-z0-9_+-]{1,20}(?:\/[A-Za-z0-9_+-]{1,20})?$/.test(z) ? z : '';
    } catch (_) { return ''; }
  }

  function mytDay(ts) { return new Date(ts + 8 * 3600 * 1000).toISOString().slice(0, 10); }

  function watchedCode(p) {
    var seg = String(p || '').toLowerCase().replace(/\.html$/, '').replace(/^\/+/, '').split('/')[0];
    return WATCHED_CODES[seg] ? seg : '';
  }

  function genVid() {
    var abc = 'abcdefghijklmnopqrstuvwxyz0123456789', out = '', i;
    try {
      var arr = new Uint8Array(10);
      window.crypto.getRandomValues(arr);
      for (i = 0; i < 10; i++) out += abc[arr[i] % abc.length];
      return out;
    } catch (_) {
      for (i = 0; i < 10; i++) out += abc[Math.floor(Math.random() * abc.length)];
      return out;
    }
  }

  function anonState(bump, pagePath) {
    var state = { vid: '', vc: 0, kr: [] };
    try {
      var ls = window.localStorage;
      if (!ls) return state;
      var vid = ls.getItem(ANON_VID_KEY) || '';
      if (!/^[a-z0-9]{8,12}$/i.test(vid)) { vid = genVid(); ls.setItem(ANON_VID_KEY, vid); }
      var today = mytDay(Date.now());
      var sameDay = ls.getItem(ANON_DAY_KEY) === today;
      var vc = sameDay ? Math.min(99, Math.max(0, Number(ls.getItem(ANON_VC_KEY)) || 0)) : 0;
      var rawKr = sameDay ? (ls.getItem(ANON_KR_KEY) || '') : '';
      var kr = rawKr ? rawKr.split(',').filter(function (k) { return Boolean(WATCHED_CODES[k]); }).slice(0, 10) : [];
      if (bump) {
        vc = Math.min(99, vc + 1);
        var code = watchedCode(pagePath);
        if (code && kr.indexOf(code) === -1 && kr.length < 10) kr.push(code);
        ls.setItem(ANON_DAY_KEY, today);
        ls.setItem(ANON_VC_KEY, String(vc));
        ls.setItem(ANON_KR_KEY, kr.join(','));
      }
      state = { vid: vid, vc: vc, kr: kr };
    } catch (_) {}
    return state;
  }

  function readOwnerMuteFragment() {
    var parts = window.location.hash.slice(1).split('&');
    var kept = [];
    var tokens = [];
    parts.forEach(function (part) {
      var equals = part.indexOf('=');
      var name = equals < 0 ? part : part.slice(0, equals);
      if (name === 'owner_mute') tokens.push(equals < 0 ? '' : part.slice(equals + 1));
      else kept.push(part);
    });
    if (!tokens.length) return '';
    var path = window.location.pathname + window.location.search + (kept.length ? '#' + kept.join('&') : '');
    window.history.replaceState(window.history.state, '', path);
    return tokens.length === 1 && OWNER_ACTIVATION_FORMAT.test(tokens[0]) ? tokens[0] : '';
  }

  function postSiteAlert(payload) {
    return fetch(ALERT_URL, {
      method: 'POST', mode: 'cors', credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: payload.event !== 'owner_mute_activate',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload)
    });
  }

  function activateOwnerMute() {
    var token = readOwnerMuteFragment();
    if (!token) return null;
    return Promise.resolve().then(function () {
      return postSiteAlert({ site: SITE_BRAND, event: 'owner_mute_activate', activationToken: token });
    }).then(function (response) {
      if (response.ok) return response.json();
    }).then(function (result) {
      if (result && OWNER_SESSION_FORMAT.test(result.sessionToken)) {
        window.localStorage.setItem(OWNER_MUTE_KEY, result.sessionToken);
      }
    }).catch(function () {});
  }

  function sendCompanionAlert(payload) {
    try {
      var sessionToken = window.localStorage.getItem(OWNER_MUTE_KEY);
      if (OWNER_SESSION_FORMAT.test(sessionToken)) payload.ownerMute = sessionToken;
    } catch (_) {}
    try { postSiteAlert(payload).catch(function () {}); } catch (_) {}
  }

  function sendAlert(eventName, label, presetAnon) {
    var pagePath = pathForAlert();
    var anon = presetAnon || anonState(false, pagePath);
    var payload = {
      site: SITE_BRAND, event: eventName, path: pagePath, label: label,
      refHost: referrerHost(), device: deviceType(), wd: false
    };
    var sc = screenSize(); if (sc) payload.screen = sc;
    var lg = clientLang(); if (lg) payload.lang = lg;
    var tz = clientTz(); if (tz) payload.tz = tz;
    if (anon.vid) { payload.vid = anon.vid; if (anon.vc) payload.vc = anon.vc; if (anon.kr.length) payload.kr = anon.kr; }
    if (uach.platform) payload.uachPlatform = uach.platform;
    if (uach.model) payload.uachModel = uach.model;
    sendCompanionAlert(payload);
  }

  function gtag() { window.dataLayer.push(arguments); }

  function track(eventName, label) {
    if (document.prerendering) return;
    label = safeText(label, 48);
    gtag('event', eventName, { site_brand: SITE_BRAND, event_label: label, transport_type: 'beacon' });
    sendAlert(eventName, label);
  }

  function sendVisit() {
    var now = Date.now();
    var pagePath = pathForAlert();
    var routeKey = SITE_BRAND + ':' + pagePath;
    try {
      var cnt = Number(sessionStorage.getItem(VISIT_COUNT_KEY)) || 0;
      if (cnt >= MAX_SESSION_VISITS) return;
      var raw = sessionStorage.getItem(VISIT_KEY);
      var map = raw ? JSON.parse(raw) : {};
      var prev = Number(map && map[routeKey]) || 0;
      if (prev > 0 && now >= prev && now - prev < VISIT_WINDOW_MS) return;
      map[routeKey] = now;
      sessionStorage.setItem(VISIT_KEY, JSON.stringify(map));
      sessionStorage.setItem(VISIT_COUNT_KEY, String(cnt + 1));
    } catch (_) {}
    var anon = anonState(true, pagePath);
    var uad = navigator.userAgentData;
    if (uad && typeof uad.getHighEntropyValues === 'function' && !uach.loaded) {
      var fired = false;
      var finish = function () { if (fired) return; fired = true; sendAlert('page_visit', '', anon); };
      var timer = setTimeout(finish, 250);
      try {
        uad.getHighEntropyValues(['model', 'platform', 'platformVersion']).then(function (h) {
          uach.loaded = true;
          if (h && typeof h.platform === 'string' && h.platform) uach.platform = h.platform;
          if (h && typeof h.model === 'string' && h.model) uach.model = h.model;
          clearTimeout(timer); finish();
        }, function () { clearTimeout(timer); finish(); });
      } catch (_) { clearTimeout(timer); finish(); }
      return;
    }
    sendAlert('page_visit', '', anon);
  }

  function onClick(event) {
    var target = event.target && event.target.closest && event.target.closest('a[href], button, [role="button"]');
    if (!target) return;
    var link = target.tagName === 'A' ? target : null;
    if (link && /^(wa\.me|api\.whatsapp\.com)$/i.test(link.hostname)) {
      track('whatsapp_click', 'whatsapp');
      return;
    }
    if (link && /^(www\.)?(scisparklab\.com|igsparkai\.com)$/i.test(link.hostname)) {
      track('outbound_site_click', link.hostname);
      return;
    }
    if (target.matches('.btn--glow, .btn--teal, [data-cta]') ||
        (link && link.origin === window.location.origin && /^(#concierge|#brand-scispark)$/.test(link.hash))) {
      track('cta_click', 'primary');
    }
  }

  function start() {
    var activation;
    try { activation = activateOwnerMute(); } catch (_) { return; }
    if (activation) activation.then(sendVisit);
    else sendVisit();
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('js', new Date());
    var host = referrerHost();
    gtag('set', {
      page_location: window.location.origin + (pathForAlert() === '[redacted]' ? '/' : pathForAlert()),
      page_referrer: host && host !== '[redacted]' ? 'https://' + host + '/' : ''
    });
    gtag('set', { site_brand: SITE_BRAND });
    gtag('config', GA_ID, { site_brand: SITE_BRAND });

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(script);

    document.addEventListener('click', onClick, true);
  }

  if (document.prerendering) {
    document.addEventListener('prerenderingchange', start, { once: true });
  } else {
    start();
  }
})();
