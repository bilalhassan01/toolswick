// random-number.js - Client-Side Cryptographically Secure Random Number Generator
(function () {
  'use strict';

  function init() {
    var minInp = document.getElementById('rngMinInput');
    var maxInp = document.getElementById('rngMaxInput');
    var countInp = document.getElementById('rngCountInput');
    var uniqueCheck = document.getElementById('rngUniqueCheck');
    var sortSel = document.getElementById('rngSortSelect');
    var generateBtn = document.getElementById('rngGenerateBtn');
    var resultsGrid = document.getElementById('rngResultsGrid');
    var copyBtn = document.getElementById('rngCopyBtn');
    var dlBtn = document.getElementById('rngDownloadBtn');
    var presets = document.getElementById('rngPresetChips');
    var lastResults = [];

    if (!minInp || !maxInp || !generateBtn) return;

    function getCryptoRandomInt(min, max) {
      var range = max - min + 1;
      var array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      return min + (array[0] % range);
    }

    function generate() {
      var min = isNaN(parseInt(minInp.value, 10)) ? 1 : parseInt(minInp.value, 10);
      var max = isNaN(parseInt(maxInp.value, 10)) ? 100 : parseInt(maxInp.value, 10);
      var count = Math.max(1, parseInt(countInp ? countInp.value : 1, 10) || 1);
      var isUnique = uniqueCheck && uniqueCheck.checked;
      var sort = sortSel ? sortSel.value : 'none';

      if (min >= max) {
        if (resultsGrid) resultsGrid.innerHTML = '<p style="color:var(--bad);">Min value must be less than Max value.</p>';
        return;
      }

      if (isUnique && count > (max - min + 1)) {
        count = max - min + 1;
        if (countInp) countInp.value = count;
      }

      var results = [];
      var set = new Set();

      while (results.length < count) {
        var num = getCryptoRandomInt(min, max);
        if (isUnique) {
          if (!set.has(num)) {
            set.add(num);
            results.push(num);
          }
        } else {
          results.push(num);
        }
      }

      if (sort === 'asc') results.sort(function (a, b) { return a - b; });
      else if (sort === 'desc') results.sort(function (a, b) { return b - a; });

      lastResults = results;
      if (resultsGrid) {
        resultsGrid.innerHTML = results.map(function (n) {
          return '<div style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:48px;padding:8px 14px;background:var(--card);border:1px solid var(--line);border-radius:6px;font-family:var(--mono);font-size:1.35rem;font-weight:700;color:var(--pri);margin:4px;">' + n + '</div>';
        }).join('');
      }
      if (window.TK && TK.setStep) TK.setStep(3);
    }

    if (presets) {
      presets.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip[data-min]');
        if (!chip) return;
        presets.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === chip); });
        minInp.value = chip.dataset.min;
        maxInp.value = chip.dataset.max;
        if (countInp && chip.dataset.cnt) countInp.value = chip.dataset.cnt;
        generate();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!lastResults.length) return;
        var text = lastResults.join(', ');
        if (window.TK && TK.copyText) TK.copyText(text, 'Numbers');
        else if (navigator.clipboard) navigator.clipboard.writeText(text);
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        if (!lastResults.length) return;
        if (window.TK && TK.downloadText) TK.downloadText('random-numbers.txt', lastResults.join('\n'));
      });
    }

    generateBtn.addEventListener('click', generate);
    generate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
