// alarm-clock.v2.js - Multi-Alarm Ticketing Desk Clock with Web Audio Presets & Snooze
(function () {
  "use strict";

  var STORE_KEY = "toolswick_alarms_v2";

  function init() {
    var clockDisplay = document.getElementById("alarmCurrentClock");
    var dateDisplay = document.getElementById("alarmCurrentDate");
    var timeInp = document.getElementById("alarmTimeInput");
    var labelInp = document.getElementById("alarmLabelInput");
    var setBtn = document.getElementById("alarmSetBtn");
    var testBtn = document.getElementById("alarmTestBtn");
    var stopBtn = document.getElementById("alarmStopBtn");
    var snooze5Btn = document.getElementById("alarmSnooze5Btn");
    var snooze10Btn = document.getElementById("alarmSnooze10Btn");
    var clearAllBtn = document.getElementById("alarmClearAllBtn");
    var statusText = document.getElementById("alarmStatusText");
    var activeBadge = document.getElementById("alarmActiveBadge");
    var ringBanner = document.getElementById("alarmRingBanner");
    var ringTitle = document.getElementById("alarmRingTitle");
    var ringSub = document.getElementById("alarmRingSub");
    var queueList = document.getElementById("alarmQueueList");
    var soundSel = document.getElementById("alarmSoundType");
    var volSlider = document.getElementById("alarmVolume");
    var volLabel = document.getElementById("alarmVolLabel");
    var repeatChk = document.getElementById("alarmRepeatDaily");
    var notifyChk = document.getElementById("alarmNotifyCheck");
    var fmt24Btn = document.getElementById("alarmFmt24");
    var fmt12Btn = document.getElementById("alarmFmt12");

    if (!clockDisplay || !timeInp) return;

    var use12h = false;
    var alarms = [];
    var ringingId = null;
    var audioLoop = null;
    var sharedAudioCtx = null;
    var lastCheckedMinute = "";

    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      if (Array.isArray(saved)) alarms = saved;
    } catch (e) {}

    function saveAlarms() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(alarms)); } catch (e) {}
    }

    function getAudioCtx() {
      if (!sharedAudioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        sharedAudioCtx = new AC();
      }
      if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
      return sharedAudioCtx;
    }

    function playToneOnce(kind) {
      var ctx = getAudioCtx();
      if (!ctx) return;
      var vol = (parseInt(volSlider ? volSlider.value : "80", 10) || 80) / 100 * 0.45;
      var t0 = ctx.currentTime;

      function note(freq, type, start, dur, gainMul) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t0 + start);
        g.gain.setValueAtTime(0.0001, t0 + start);
        g.gain.linearRampToValueAtTime(vol * (gainMul || 1), t0 + start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0 + start);
        osc.stop(t0 + start + dur + 0.02);
      }

      if (kind === "chime") {
        note(523.25, "sine", 0, 0.35, 0.9);
        note(659.25, "sine", 0.14, 0.4, 0.9);
        note(783.99, "sine", 0.28, 0.55, 1.0);
      } else if (kind === "bell") {
        note(880, "triangle", 0, 0.75, 1.0);
        note(1318.5, "sine", 0.02, 0.5, 0.45);
      } else if (kind === "radar") {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, t0);
        osc.frequency.exponentialRampToValueAtTime(1040, t0 + 0.38);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(vol * 0.7, t0 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      } else if (kind === "urgent") {
        note(987.77, "square", 0, 0.14, 0.8);
        note(1318.51, "square", 0.17, 0.14, 0.8);
        note(987.77, "square", 0.34, 0.14, 0.8);
      } else {
        note(880, "square", 0, 0.16, 0.75);
        note(880, "square", 0.22, 0.16, 0.75);
      }
    }

    function formatDisplayTime(hm) {
      if (!use12h) return hm;
      var parts = hm.split(":");
      var h = parseInt(parts[0], 10);
      var ap = h >= 12 ? "PM" : "AM";
      var h12 = h % 12 || 12;
      return String(h12).padStart(2, "0") + ":" + parts[1] + " " + ap;
    }

    function secsUntilAlarm(hm, now) {
      var p = hm.split(":");
      var ah = parseInt(p[0], 10);
      var am = parseInt(p[1], 10);
      var target = new Date(now);
      target.setHours(ah, am, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      return Math.max(0, Math.round((target - now) / 1000));
    }

    function formatCountdown(secs) {
      var h = Math.floor(secs / 3600);
      var m = Math.floor((secs % 3600) / 60);
      var s = secs % 60;
      if (h > 0) return h + "h " + m + "m " + s + "s";
      if (m > 0) return m + "m " + s + "s";
      return s + "s";
    }

    function escapeHtml(str) {
      return window.TK && TK.esc ? TK.esc(str) : String(str).replace(/[&<>"']/g, "");
    }

    function renderQueue() {
      var now = new Date();
      var enabled = alarms.filter(function (a) { return a.enabled; });
      if (activeBadge) {
        if (ringingId) {
          activeBadge.className = "pill bad";
          activeBadge.textContent = "Ringing Now";
        } else if (enabled.length > 0) {
          activeBadge.className = "pill ok";
          activeBadge.textContent = enabled.length + " Active";
        } else {
          activeBadge.className = "pill";
          activeBadge.textContent = "No active alarm";
        }
      }

      if (!queueList) return;
      if (!alarms.length) {
        queueList.innerHTML = '<div class="hint" style="text-align:center;padding:12px;">No alarms scheduled yet. Add one on the left to build your queue.</div>';
        return;
      }

      var sorted = alarms.slice().sort(function (a, b) { return a.time.localeCompare(b.time); });
      queueList.innerHTML = sorted.map(function (a) {
        var leftSecs = secsUntilAlarm(a.time, now);
        var statePill = a.id === ringingId
          ? '<span class="pill bad">Ringing</span>'
          : (a.enabled ? '<span class="pill ok">In ' + formatCountdown(leftSecs) + "</span>" : '<span class="pill">Paused</span>');
        return (
          '<div class="tk-list-item">' +
            '<div>' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong class="mono" style="font-size:15px;">' + escapeHtml(formatDisplayTime(a.time)) + "</strong>" +
                statePill +
                (a.repeat ? '<span class="tag">Daily</span>' : "") +
              "</div>" +
              '<div class="sub">' + escapeHtml(a.label || "Alarm") + " &middot; " + escapeHtml(a.sound || "digital") + "</div>" +
            "</div>" +
            '<div class="btns">' +
              '<button type="button" class="btn ghost small" data-toggle="' + a.id + '">' + (a.enabled ? "Pause" : "Enable") + "</button>" +
              '<button type="button" class="btn danger small" data-del="' + a.id + '">Delete</button>' +
            "</div>" +
          "</div>"
        );
      }).join("");
    }

    function triggerAlarm(alarmObj) {
      ringingId = alarmObj.id;
      var snd = alarmObj.sound || (soundSel ? soundSel.value : "digital");
      if (ringBanner) ringBanner.style.display = "flex";
      if (ringTitle) ringTitle.textContent = "WAKE UP: " + (alarmObj.label || "Alarm") + " (" + formatDisplayTime(alarmObj.time) + ")";
      if (ringSub) ringSub.textContent = "Playing \"" + snd + "\" tone. Choose Snooze or Stop.";
      if (clockDisplay) clockDisplay.className = "tk-hero-digits is-bad";

      if (!alarmObj.repeat) alarmObj.enabled = false;
      saveAlarms();
      renderQueue();

      clearInterval(audioLoop);
      playToneOnce(snd);
      audioLoop = setInterval(function () { playToneOnce(snd); }, 950);

      if (notifyChk && notifyChk.checked && "Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("Toolswick Alarm: " + (alarmObj.label || "Wake Up"), { body: "Scheduled for " + formatDisplayTime(alarmObj.time) });
        } catch (e) {}
      }
    }

    function stopRinging(msg) {
      clearInterval(audioLoop);
      audioLoop = null;
      ringingId = null;
      if (ringBanner) ringBanner.style.display = "none";
      if (clockDisplay) clockDisplay.className = "tk-hero-digits is-pri";
      if (statusText && msg) statusText.textContent = msg;
      renderQueue();
    }

    function addAlarm(hm, label, sound, repeat) {
      if (!hm) return;
      var item = {
        id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
        time: hm,
        label: label || "Alarm",
        sound: sound || (soundSel ? soundSel.value : "digital"),
        repeat: !!repeat,
        enabled: true
      };
      alarms.push(item);
      saveAlarms();
      renderQueue();
      if (window.TK && TK.toast) TK.toast("Alarm set for " + formatDisplayTime(hm), "success");
    }

    function updateClock() {
      var now = new Date();
      clockDisplay.textContent = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: use12h
      });
      if (dateDisplay) {
        dateDisplay.textContent = now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
          year: "numeric"
        });
      }

      var curHM = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      if (curHM !== lastCheckedMinute && now.getSeconds() <= 2) {
        lastCheckedMinute = curHM;
        for (var i = 0; i < alarms.length; i++) {
          if (alarms[i].enabled && alarms[i].time === curHM) {
            triggerAlarm(alarms[i]);
            break;
          }
        }
      }

      var enabled = alarms.filter(function (a) { return a.enabled; });
      if (statusText && !ringingId) {
        if (enabled.length) {
          var next = enabled.map(function (a) {
            return { alarm: a, secs: secsUntilAlarm(a.time, now) };
          }).sort(function (x, y) { return x.secs - y.secs; })[0];
          statusText.textContent = 'Next alarm: "' + (next.alarm.label || "Alarm") + '" at ' + formatDisplayTime(next.alarm.time) + " (rings in " + formatCountdown(next.secs) + ")";
        } else {
          statusText.textContent = "Pick a time or quick preset to schedule an alarm.";
        }
      }
      renderQueue();
    }

    if (volSlider && volLabel) {
      volSlider.addEventListener("input", function () {
        volLabel.textContent = volSlider.value + "%";
      });
    }

    if (notifyChk) {
      notifyChk.addEventListener("change", function () {
        if (notifyChk.checked && "Notification" in window && Notification.permission === "default") {
          Notification.requestPermission();
        }
      });
    }

    if (fmt24Btn && fmt12Btn) {
      [fmt24Btn, fmt12Btn].forEach(function (b) {
        b.addEventListener("click", function () {
          use12h = b.getAttribute("data-fmt") === "12";
          fmt24Btn.classList.toggle("on", !use12h);
          fmt12Btn.classList.toggle("on", use12h);
          updateClock();
        });
      });
    }

    var chipsWrap = document.getElementById("alarmPresetChips");
    if (chipsWrap) {
      chipsWrap.addEventListener("click", function (e) {
        var c = e.target.closest(".chip");
        if (!c) return;
        var rel = c.getAttribute("data-rel");
        var fixed = c.getAttribute("data-fixed");
        if (rel) {
          var t = new Date(Date.now() + parseInt(rel, 10) * 60000);
          timeInp.value = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
          if (labelInp) labelInp.value = "+" + rel + " min timer alarm";
        } else if (fixed) {
          timeInp.value = fixed;
          if (labelInp) labelInp.value = c.textContent + " Alarm";
        }
        if (window.TK && TK.toast) TK.toast("Time loaded: " + timeInp.value + ". Click + Set Alarm to activate.", "info");
      });
    }

    if (setBtn) {
      setBtn.addEventListener("click", function () {
        var hm = timeInp.value;
        if (!hm) return;
        addAlarm(
          hm,
          labelInp ? labelInp.value.trim() : "Wake Up",
          soundSel ? soundSel.value : "digital",
          repeatChk && repeatChk.checked
        );
      });
    }

    if (testBtn) {
      testBtn.addEventListener("click", function () {
        var kind = soundSel ? soundSel.value : "digital";
        playToneOnce(kind);
        if (window.TK && TK.toast) TK.toast("Playing " + kind + " preview", "info");
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener("click", function () { stopRinging("Alarm stopped."); });
    }

    [
      [snooze5Btn, 5],
      [snooze10Btn, 10]
    ].forEach(function (pair) {
      if (pair[0]) {
        pair[0].addEventListener("click", function () {
          var target = new Date(Date.now() + pair[1] * 60000);
          var hm = String(target.getHours()).padStart(2, "0") + ":" + String(target.getMinutes()).padStart(2, "0");
          stopRinging("Snoozed for " + pair[1] + " minutes (until " + formatDisplayTime(hm) + ").");
          addAlarm(hm, "Snoozed Alarm (+" + pair[1] + "m)", soundSel ? soundSel.value : "digital", false);
        });
      }
    });

    if (queueList) {
      queueList.addEventListener("click", function (e) {
        var tBtn = e.target.closest("[data-toggle]");
        if (tBtn) {
          var tid = tBtn.getAttribute("data-toggle");
          alarms.forEach(function (a) { if (a.id === tid) a.enabled = !a.enabled; });
          saveAlarms();
          renderQueue();
          return;
        }
        var dBtn = e.target.closest("[data-del]");
        if (dBtn) {
          var did = dBtn.getAttribute("data-del");
          if (ringingId === did) stopRinging("Alarm deleted.");
          alarms = alarms.filter(function (a) { return a.id !== did; });
          saveAlarms();
          renderQueue();
        }
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener("click", function () {
        alarms = [];
        saveAlarms();
        stopRinging("All alarms cleared.");
      });
    }

    var def = new Date();
    def.setHours(def.getHours() + 1, 0, 0, 0);
    timeInp.value = String(def.getHours()).padStart(2, "0") + ":" + String(def.getMinutes()).padStart(2, "0");

    updateClock();
    setInterval(updateClock, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
