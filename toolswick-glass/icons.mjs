/* Toolswick Glass, native ESM. Keep icons.svg and glass.css next to this file. */
const known = new Set(["compress-image","png-to-jpg","jpg-to-png","webp-to-jpg","convert-to-webp","resize-image","crop-image","rotate-image","watermark-image","exif-viewer","image-base64","color-picker","favicon-generator","photo-collage","meme-generator","social-media-resizer","image-effects","image-info","passport-photo","add-text-image","resize-multiple-images","convert-multiple-images","compress-multiple-images","webp-to-png","merge-images","gif-maker","compress-pdf","pdf-to-image","merge-pdf","split-pdf","rotate-pdf","delete-pdf-pages","jpg-to-pdf","reorder-pdf","pdf-page-numbers","pdf-watermark","pdf-info","pdf-text","pdf-crop","pdf-to-text","duplicate-pdf-pages","sign-pdf","protect-pdf","unlock-pdf","flatten-pdf","redact-pdf","extract-pdf-pages","txt-to-pdf","pdf-reader","percentage-calculator","age-calculator","bmi-calculator","loan-calculator","length-converter","weight-converter","temperature-converter","area-converter","volume-converter","speed-converter","data-converter","time-converter","pressure-converter","energy-converter","angle-converter","discount-calculator","tax-calculator","interest-calculator","fuel-calculator","salary-calculator","mortgage-calculator","date-calculator","ratio-calculator","gpa-calculator","world-clock","stopwatch","tip-calculator","split-bill-calculator","vat-calculator","grade-calculator","scientific-calculator","calorie-calculator","body-fat-calculator","sleep-calculator","pregnancy-calculator","fraction-calculator","speed-distance-time","investment-calculator","retirement-calculator","zakat-calculator","electricity-bill-calculator","statistics-calculator","period-tracker","power-converter","frequency-converter","equation-solver","svg-to-png","base64-tool","remove-exif","word-counter","json-formatter","qr-code-generator","url-encoder","html-encoder","csv-json","xml-formatter","sql-formatter","regex-tester","password-generator","uuid-generator","hash-generator","jwt-decoder","timestamp-converter","cron-generator","json-to-typescript","color-converter","css-gradient","css-box-shadow","number-converter","file-info","csv-viewer","tsv-csv","gzip-tool","data-uri","barcode-generator","invoice-generator","receipt-generator","resume-builder","business-card","certificate-maker","signature-maker","social-post-maker","og-image-maker","search-preview","keyword-density","robots-generator","sitemap-generator","meta-tags-generator","html-formatter","css-formatter","json-tree-viewer","wifi-qr-code-generator","random-number-generator","password-strength-checker","color-contrast-checker","color-palette-generator","text-case-converter","text-tools","find-replace","text-compare","lorem-ipsum","slug-generator","markdown-editor","extract-emails","morse-code","word-frequency","binary-text","html-text-converter","number-to-words","text-repeater","timezone-converter","countdown-timer","pomodoro-timer","alarm-clock","text-to-speech","metronome","tone-generator","audio-cutter","random-picker","dice-roller","coin-flip","typing-speed-test","reaction-time-test","click-speed-test","random-name-generator","love-calculator","image-tools","pdf-tools","calculators","developer-data","text-writing","time-date","audio-tools","productivity","ui-grid","ui-list","ui-search","ui-star","ui-bookmark","ui-sun","ui-moon","ui-launch","ui-download","ui-upload","ui-back","ui-copy","ui-next","ui-close","ui-chevron","ui-check","ui-privacy","ui-settings","ui-command","ui-menu","ui-refresh","ui-trash","ui-expand","ui-share"]);
const defaultSprite = new URL('./icons.svg', import.meta.url).href;

/** Accepts a slug, a root-relative path, or a full tool URL. */
export function glassSlug(input) {
  if (typeof input !== 'string' || !input.trim()) return null;
  try {
    const { pathname } = new URL(input.trim(), 'https://toolswick.com/');
    const key = pathname.replace(/\/index\.html?$/i, '/').replace(/^\/+|\/+$/g, '').toLowerCase();
    return known.has(key) ? key : null;
  } catch { return null; }
}

/** Calls can return null for new routes. Keep the old artwork on unknown tools. */
export function glassIcon(input, { size, plain = false, sprite = defaultSprite } = {}) {
  const slug = glassSlug(input);
  if (!slug) return null;
  const span = document.createElement('span');
  span.className = plain ? 'twg-mark' : 'twg-icon';
  span.setAttribute('aria-hidden', 'true');
  span.dataset.twgSlug = slug;
  if (Number.isFinite(size) && size > 0) span.style.setProperty('--twg-size', size + 'px');
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', sprite + '#twg-' + slug);
  svg.append(use);
  span.append(svg);
  return span;
}

/** Optional adapter for Toolswick's server-rendered homepage, including Popular Tools.
 * Keep existing cards, links, badges, text, listeners, search and order.
 * Run again after your own search render if the page replaces card elements.
 */
export function applyToolCards(root = document, options = {}) {
  let updated = 0;
  const missing = new Set();
  for (const link of root.querySelectorAll('a.card[href]')) {
    const old = link.querySelector('.card-top-row > .card-icon-box, .card-top-row > [data-twg-slug]');
    if (!old) continue;
    const href = link.getAttribute('href');
    const slug = glassSlug(href);
    if (!slug) { missing.add(href); continue; }
    if (old.dataset.twgSlug === slug) continue;
    const next = glassIcon(slug, options);
    old.replaceWith(next);
    ++updated;
  }
  return { updated, missing: [...missing] };
}

