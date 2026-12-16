// UUID v4 Generator
(function () {
  var countInp = document.getElementById('uuidCount');
  var upperCb = document.getElementById('uuidUpper');
  var noHyphensCb = document.getElementById('uuidNoHyphens');
  var bracesCb = document.getElementById('uuidBraces');
  var out = document.getElementById('uuidOutput');
  var genBtn = document.getElementById('uuidGenerate');
  var copyBtn = document.getElementById('uuidCopy');
  var dlBtn = document.getElementById('uuidDownload');
  var clearBtn = document.getElementById('uuidClear');
  var chipsWrap = document.getElementById('uuidCountChips');

  function generateUUID() {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function syncChips(count) {
    if (!chipsWrap) return;
    chipsWrap.querySelectorAll('.chip').forEach(function (ch) {
      ch.classList.toggle('on', parseInt(ch.dataset.n, 10) === count);
    });
  }

  function generate() {
    if (!out || !countInp) return;
    var count = Math.min(50, Math.max(1, parseInt(countInp.value, 10) || 1));
    syncChips(count);
    var isUpper = upperCb && upperCb.checked;
    var noHyphens = noHyphensCb && noHyphensCb.checked;
    var withBraces = bracesCb && bracesCb.checked;

    var uuids = [];
    for (var i = 0; i < count; i++) {
      var u = generateUUID();
      if (noHyphens) u = u.replace(/-/g, '');
      if (isUpper) u = u.toUpperCase();
      if (withBraces) u = '{' + u + '}';
      uuids.push(u);
    }

    out.value = uuids.join('\n');
    if (window.TK && TK.setStep) TK.setStep(3);
  }

  if (chipsWrap) {
    chipsWrap.addEventListener('click', function (e) {
      var b = e.target.closest('.chip[data-n]');
      if (!b || !countInp) return;
      countInp.value = b.dataset.n;
      generate();
    });
  }

  if (genBtn) genBtn.addEventListener('click', generate);
  [countInp, upperCb, noHyphensCb, bracesCb].forEach(function (el) {
    if (el) el.addEventListener('change', generate);
  });

  if (copyBtn) copyBtn.addEventListener('click', function () {
    if (!out || !out.value) return;
    if (window.TK && TK.copyText) TK.copyText(out.value, 'UUIDs');
    else if (navigator.clipboard) navigator.clipboard.writeText(out.value);
  });

  if (dlBtn) dlBtn.addEventListener('click', function () {
    if (!out || !out.value) return;
    if (window.TK && TK.downloadText) TK.downloadText('uuids.txt', out.value);
  });

  if (clearBtn) clearBtn.addEventListener('click', function () {
    if (out) out.value = '';
  });

  generate();
})();
