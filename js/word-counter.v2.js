// word-counter.js - Client-Side Word, Character, Sentence, Keyword and Goal Statistics
(function () {
  'use strict';

  function init() {
    var textEl = document.getElementById("text");
    var clearBtn = document.getElementById("clearBtn");
    var uploadBtn = document.getElementById("wordUploadBtn");
    var copyBtn = document.getElementById("wordCopyBtn");
    var dlBtn = document.getElementById("wordDlBtn");
    var fileInput = document.getElementById("wordFileInput");
    var goalChips = document.getElementById("wcGoalChips");
    var goalStatus = document.getElementById("wcGoalStatus");
    var goalBarWrap = document.getElementById("wcGoalBarWrap");
    var goalBar = document.getElementById("wcGoalBar");
    var kwEl = document.getElementById("wcTopKeywords");

    if (!textEl) return;

    var goalType = "none";
    var goalLimit = 0;

    function calc() {
      var t = textEl.value || "";
      var trimmed = t.trim();
      var wordList = trimmed ? trimmed.split(/\s+/) : [];
      var words = wordList.length;
      var sentences = trimmed ? (trimmed.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []).length : 0;
      var paras = trimmed ? trimmed.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length : 0;

      // Unique words + Top 5 non-trivial keywords
      var freq = {};
      var uniqCount = 0;
      var stop = { the:1, and:1, for:1, that:1, with:1, this:1, from:1, are:1, was:1, were:1, have:1, has:1, you:1, your:1, not:1, but:1 };
      wordList.forEach(function (w) {
        var clean = w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
        if (!clean) return;
        if (!freq[clean]) uniqCount++;
        freq[clean] = (freq[clean] || 0) + 1;
      });

      var topKws = Object.keys(freq)
        .filter(function (k) { return k.length >= 3 && !stop[k]; })
        .sort(function (a, b) { return freq[b] - freq[a]; })
        .slice(0, 5);

      if (kwEl) {
        if (topKws.length) {
          kwEl.innerHTML = topKws.map(function (k) {
            var safe = (window.TK && TK.esc) ? TK.esc(k) : k;
            return '<span class="pill">' + safe + ' (' + freq[k] + ')</span>';
          }).join(" ");
        } else {
          kwEl.textContent = "Type or paste text to inspect keyword density.";
        }
      }

      function mins(wpm) {
        var m = words / wpm;
        return words === 0 ? "0 sec" : m < 1 ? Math.max(1, Math.round(m * 60)) + " sec" : Math.round(m * 10) / 10 + " min";
      }

      function estReadingTime(w) {
        if (w === 0) return "0 min";
        var m = Math.round((w / 200) * 2) / 2;
        return Math.max(0.5, m) + " min";
      }

      var vals = {
        w: words,
        c: t.length,
        cs: t.replace(/\s/g, "").length,
        uq: uniqCount,
        s: sentences,
        p: paras,
        rt: estReadingTime(words),
        st: mins(130)
      };

      Object.keys(vals).forEach(function (k) {
        var el = document.getElementById("v-" + k);
        if (el) el.textContent = typeof vals[k] === "number" ? vals[k].toLocaleString() : vals[k];
      });

      if (goalStatus && goalBarWrap && goalBar) {
        if (goalType === "none" || !goalLimit) {
          goalBarWrap.hidden = true;
          goalStatus.textContent = words ? words.toLocaleString() + " words · " + t.length.toLocaleString() + " chars" : "No limit set";
          goalStatus.style.color = "var(--mut)";
        } else {
          goalBarWrap.hidden = false;
          var cur = goalType === "chars" ? t.length : words;
          var pct = Math.min(100, Math.round((cur / goalLimit) * 100));
          goalBar.style.width = pct + "%";
          var over = cur > goalLimit;
          goalBar.style.background = over ? "var(--bad)" : pct >= 85 ? "var(--ok)" : "var(--pri)";
          goalStatus.style.color = over ? "var(--bad)" : "var(--ink)";
          goalStatus.textContent = cur.toLocaleString() + " / " + goalLimit.toLocaleString() + " " + goalType + (over ? " (Over limit)" : " (" + pct + "%)");
        }
      }
    }

    if (goalChips) {
      goalChips.addEventListener("click", function (e) {
        var btn = e.target.closest(".chip[data-limit]");
        if (!btn) return;
        goalChips.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c === btn); });
        goalType = btn.dataset.type || "none";
        goalLimit = parseInt(btn.dataset.limit, 10) || 0;
        calc();
      });
    }

    textEl.addEventListener("input", calc);

    textEl.addEventListener("dragover", function (e) {
      e.preventDefault();
      textEl.style.borderColor = "var(--pri)";
    });
    textEl.addEventListener("dragleave", function () {
      textEl.style.borderColor = "";
    });
    textEl.addEventListener("drop", function (e) {
      e.preventDefault();
      textEl.style.borderColor = "";
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadFile(e.dataTransfer.files[0]);
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        textEl.value = "";
        calc();
        textEl.focus();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!textEl.value) {
          if (window.TK && TK.toast) TK.toast("Nothing to copy yet.", "warn");
          return;
        }
        if (window.TK && TK.copyText) TK.copyText(textEl.value, "Text");
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!textEl.value) {
          if (window.TK && TK.toast) TK.toast("Nothing to download yet.", "warn");
          return;
        }
        if (window.TK && TK.downloadText) TK.downloadText("word-counter-text.txt", textEl.value);
      });
    }

    function loadFile(file) {
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        if (window.TK && TK.toast) TK.toast("File exceeds 10MB limit.", "error");
        if (fileInput) fileInput.value = "";
        return;
      }

      var reader = new FileReader();
      reader.onload = function (e) {
        textEl.value = (e.target && e.target.result) || "";
        calc();
        if (fileInput) fileInput.value = "";
        if (window.TK && TK.toast) TK.toast("Loaded " + file.name + " (" + (file.size / 1024).toFixed(1) + " KB)", "success");
      };
      reader.onerror = function () {
        if (window.TK && TK.toast) TK.toast("Failed to read text file.", "error");
        if (fileInput) fileInput.value = "";
      };
      reader.readAsText(file, "UTF-8");
    }

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener("click", function () { fileInput.click(); });
    }

    if (fileInput) {
      fileInput.addEventListener("change", function (e) {
        var file = (e.target && e.target.files && e.target.files[0]) || (fileInput.files && fileInput.files[0]);
        if (file) loadFile(file);
      });
    }

    calc();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
