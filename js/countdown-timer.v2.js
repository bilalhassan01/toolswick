/**
 * Event Countdown Timer (Toolswick Ticketing Desk Edition)
 * Live event countdown with quick target presets, localStorage persistence, shareable URL hash, and Web Audio chime.
 */
(function () {
  const STORAGE_KEY = 'toolswick_event_countdown_v1';

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toYmd(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function toHm(d) {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function playChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.14);
        gain.gain.setValueAtTime(0.25, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.55);
      });
    } catch {}
  }

  function init() {
    const titleInput = document.getElementById('countTitleInput');
    const dateInput = document.getElementById('countTargetDate');
    const timeInput = document.getElementById('countTargetTime');
    const startBtn = document.getElementById('countStartBtn');
    const resetBtn = document.getElementById('countResetBtn');
    const bannerTitle = document.getElementById('countBannerTitle');
    const livePill = document.getElementById('countLivePill');
    const dDisplay = document.getElementById('countDaysDisplay');
    const hDisplay = document.getElementById('countHoursDisplay');
    const mDisplay = document.getElementById('countMinsDisplay');
    const sDisplay = document.getElementById('countSecsDisplay');
    const statusMsg = document.getElementById('countStatusMsg');
    const soundChk = document.getElementById('countSoundCheck');
    const shareBtn = document.getElementById('countShareBtn');
    const testChimeBtn = document.getElementById('countTestChimeBtn');
    const presetChips = document.querySelectorAll('#countPresetChips .chip');
    if (!dateInput || !startBtn) return;

    let intervalId = null;
    let chimePlayed = false;

    function setNewYearDefault() {
      const nextYear = new Date().getFullYear() + 1;
      titleInput.value = `New Year ${nextYear}`;
      dateInput.value = `${nextYear}-01-01`;
      timeInput.value = '00:00';
    }

    function applyHashOrSaved() {
      const hash = window.location.hash ? window.location.hash.slice(1) : '';
      if (hash && hash.includes('date=')) {
        const params = new URLSearchParams(hash);
        if (params.get('title')) titleInput.value = params.get('title');
        if (params.get('date')) dateInput.value = params.get('date');
        if (params.get('time')) timeInput.value = params.get('time');
        presetChips.forEach((c) => c.classList.remove('on'));
        return;
      }
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && saved.date) {
          titleInput.value = saved.title || 'Event Countdown';
          dateInput.value = saved.date;
          timeInput.value = saved.time || '00:00';
          return;
        }
      } catch {}
      setNewYearDefault();
    }

    function saveState() {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            title: titleInput.value.trim(),
            date: dateInput.value,
            time: timeInput.value || '00:00',
          })
        );
      } catch {}
    }

    function updateCountdown() {
      const targetStr = `${dateInput.value}T${timeInput.value || '00:00'}:00`;
      const targetMs = new Date(targetStr).getTime();
      const title = titleInput.value.trim() || 'Event Countdown';
      if (bannerTitle) bannerTitle.textContent = title;

      if (!Number.isFinite(targetMs)) {
        if (statusMsg) statusMsg.textContent = 'Please select a valid target date and time.';
        if (livePill) { livePill.textContent = 'Invalid'; livePill.className = 'pill warn'; }
        return;
      }

      const diff = targetMs - Date.now();
      if (diff <= 0) {
        if (dDisplay) dDisplay.textContent = '00';
        if (hDisplay) hDisplay.textContent = '00';
        if (mDisplay) mDisplay.textContent = '00';
        if (sDisplay) sDisplay.textContent = '00';
        if (livePill) { livePill.textContent = 'Reached'; livePill.className = 'pill bad'; }
        if (statusMsg) statusMsg.textContent = `${title} has arrived!`;
        if (!chimePlayed && soundChk && soundChk.checked) {
          chimePlayed = true;
          playChime();
        }
        return;
      }

      chimePlayed = false;
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      if (dDisplay) dDisplay.textContent = pad(days);
      if (hDisplay) hDisplay.textContent = pad(hours);
      if (mDisplay) mDisplay.textContent = pad(mins);
      if (sDisplay) sDisplay.textContent = pad(secs);
      if (livePill) { livePill.textContent = 'Counting'; livePill.className = 'pill ok'; }
      if (statusMsg) {
        statusMsg.textContent = `Counting down to ${new Date(targetMs).toLocaleString()}`;
      }
    }

    function startTimer() {
      clearInterval(intervalId);
      saveState();
      updateCountdown();
      intervalId = setInterval(updateCountdown, 1000);
    }

    presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        presetChips.forEach((c) => c.classList.toggle('on', c === chip));
        const p = chip.dataset.preset;
        const now = new Date();
        if (p === '15m') {
          const t = new Date(now.getTime() + 15 * 60000);
          titleInput.value = '15-Minute Sprint';
          dateInput.value = toYmd(t);
          timeInput.value = toHm(t);
        } else if (p === '1h') {
          const t = new Date(now.getTime() + 60 * 60000);
          titleInput.value = '1-Hour Focus Block';
          dateInput.value = toYmd(t);
          timeInput.value = toHm(t);
        } else if (p === 'tonight') {
          const t = new Date(now);
          t.setHours(20, 0, 0, 0);
          if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
          titleInput.value = 'Tonight 8:00 PM';
          dateInput.value = toYmd(t);
          timeInput.value = '20:00';
        } else if (p === 'tomorrow') {
          const t = new Date(now);
          t.setDate(t.getDate() + 1);
          titleInput.value = 'Tomorrow Morning';
          dateInput.value = toYmd(t);
          timeInput.value = '09:00';
        } else if (p === 'eom') {
          const t = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 0);
          titleInput.value = 'End of Month';
          dateInput.value = toYmd(t);
          timeInput.value = '23:59';
        } else {
          setNewYearDefault();
        }
        startTimer();
      });
    });

    startBtn.addEventListener('click', startTimer);
    [titleInput, dateInput, timeInput].forEach((el) => {
      el.addEventListener('input', startTimer);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        setNewYearDefault();
        presetChips.forEach((c) => c.classList.toggle('on', c.dataset.preset === 'nye'));
        startTimer();
        if (window.TK && TK.toast) TK.toast('Countdown reset', 'info');
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const params = new URLSearchParams({
          title: titleInput.value.trim() || 'Event Countdown',
          date: dateInput.value,
          time: timeInput.value || '00:00',
        });
        const shareUrl = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
        window.history.replaceState(null, '', `#${params.toString()}`);
        if (window.TK && TK.copyText) TK.copyText(shareUrl, 'Share Link');
      });
    }

    if (testChimeBtn) {
      testChimeBtn.addEventListener('click', playChime);
    }

    applyHashOrSaved();
    startTimer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
