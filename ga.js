(function () {
  try { if (window.top !== window.self) return; } catch (_) { return; }

  var GA_ID = 'G-BR8ZX96245'; // 1-line swap if a dedicated GA4 stream is created later
  var SITE_BRAND = 'igsparkcentre';
  var ALERT_URL = 'https://scisparklab.com/api/site-alert';
  var VISIT_KEY = 'igspark_v_ts';
  var VISIT_WINDOW_MS = 20 * 60 * 1000;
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

  function sendAlert(eventName, label) {
    var body = JSON.stringify({
      site: SITE_BRAND,
      event: eventName,
      path: pathForAlert(),
      label: label,
      refHost: referrerHost(),
      device: deviceType(),
      wd: false
    });

    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ALERT_URL, body)) return;
    } catch (_) {}
    try {
      fetch(ALERT_URL, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: body
      }).catch(function () {});
    } catch (_) {}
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
    try {
      var previous = Number(sessionStorage.getItem(VISIT_KEY));
      if (previous > 0 && now >= previous && now - previous < VISIT_WINDOW_MS) return;
      sessionStorage.setItem(VISIT_KEY, String(now));
    } catch (_) {}
    sendAlert('page_visit', '');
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
    sendVisit();
  }

  if (document.prerendering) {
    document.addEventListener('prerenderingchange', start, { once: true });
  } else {
    start();
  }
})();
