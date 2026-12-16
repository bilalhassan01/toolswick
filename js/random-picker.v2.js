// random-picker.js - Client-Side Random Item Picker & Raffle Winner Generator
(function () {
  'use strict';

  function init() {
    var listInp = document.getElementById('pickerListInput');
    var pickBtn = document.getElementById('pickerPickBtn');
    var shuffleBtn = document.getElementById('pickerShuffleBtn');
    var copyBtn = document.getElementById('pickerCopyBtn');
    var clearHistBtn = document.getElementById('pickerClearHistBtn');
    var removeCheck = document.getElementById('pickerRemoveCheck');
    var winnerDisplay = document.getElementById('pickerWinnerDisplay');
    var historyList = document.getElementById('pickerHistoryList');
    var countInp = document.getElementById('pickerCountInput');
    var lastWinners = [];

    if (!listInp || !pickBtn) return;

    function getItems() {
      return listInp.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    }

    function cryptoRand(max) {
      var arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] % max;
    }

    function esc(s) {
      return (window.TK && TK.esc) ? TK.esc(s) : String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function pickWinner() {
      var items = getItems();
      if (items.length === 0) {
        if (winnerDisplay) winnerDisplay.textContent = 'Please enter at least 1 item.';
        return;
      }

      var drawCount = Math.min(items.length, Math.max(1, parseInt(countInp ? countInp.value : 1, 10) || 1));
      pickBtn.disabled = true;
      var counter = 0;
      var totalSteps = 16;

      var interval = setInterval(function () {
        if (winnerDisplay) winnerDisplay.textContent = items[cryptoRand(items.length)];
        counter++;
        if (counter >= totalSteps) {
          clearInterval(interval);
          pickBtn.disabled = false;

          var pool = items.slice();
          var winners = [];
          for (var k = 0; k < drawCount && pool.length > 0; k++) {
            var idx = cryptoRand(pool.length);
            winners.push(pool.splice(idx, 1)[0]);
          }
          lastWinners = winners;

          if (winnerDisplay) {
            winnerDisplay.style.color = 'var(--pri)';
            if (winners.length === 1) {
              winnerDisplay.textContent = winners[0];
            } else {
              winnerDisplay.innerHTML = winners.map(function (w, i) {
                return '<span class="pill ok" style="font-size:14px;padding:6px 12px;">#' + (i + 1) + ' ' + esc(w) + '</span>';
              }).join('');
            }
          }

          if (removeCheck && removeCheck.checked) {
            listInp.value = pool.join('\n');
          }

          if (historyList) {
            var li = document.createElement('div');
            li.style.padding = '5px 0';
            li.style.borderBottom = '1px solid var(--line)';
            li.innerHTML = '<span style="color:var(--mut);">' + new Date().toLocaleTimeString() + ':</span> <strong>' + esc(winners.join(', ')) + '</strong>';
            historyList.prepend(li);
          }
          if (window.TK && TK.setStep) TK.setStep(3);
        }
      }, 45);
    }

    function shuffle() {
      var items = getItems();
      for (var i = items.length - 1; i > 0; i--) {
        var j = cryptoRand(i + 1);
        var t = items[i]; items[i] = items[j]; items[j] = t;
      }
      listInp.value = items.join('\n');
    }

    pickBtn.addEventListener('click', pickWinner);
    if (shuffleBtn) shuffleBtn.addEventListener('click', shuffle);
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var txt = lastWinners.length ? lastWinners.join('\n') : (winnerDisplay ? winnerDisplay.textContent : '');
      if (!txt || txt === 'Ready to pick!') return;
      if (window.TK && TK.copyText) TK.copyText(txt, 'Winner');
    });
    if (clearHistBtn && historyList) clearHistBtn.addEventListener('click', function () {
      historyList.innerHTML = '';
    });

    if (!listInp.value) {
      listInp.value = 'Apple\nBanana\nCherry\nDragonfruit\nElderberry';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
