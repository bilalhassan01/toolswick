/**
 * Stopwatch & Countdown Timer (Toolswick Ticketing Desk Edition)
 * High-res requestAnimationFrame stopwatch, lap KPI analysis, CSV export, keyboard shortcuts, and Pomodoro/Countdown timer.
 */
(function () {
  function init() {
    const tabSw = document.getElementById('timerTabStopwatch');
    const tabCd = document.getElementById('timerTabCountdown');
    const panelSw = document.getElementById('timerPanelStopwatch');
    const panelCd = document.getElementById('timerPanelCountdown');
    const titleSyncChk = document.getElementById('swTitleSync');
    if (!tabSw || !panelSw) return;

    const baseTitle = document.title;
    let activeTab = 'sw';

    function switchTab(mode) {
      activeTab = mode;
      const isSw = mode === 'sw';
      tabSw.classList.toggle('on', isSw);
      tabSw.setAttribute('aria-selected', isSw ? 'true' : 'false');
      tabCd.classList.toggle('on', !isSw);
      tabCd.setAttribute('aria-selected', !isSw ? 'true' : 'false');
      panelSw.style.display = isSw ? 'block' : 'none';
      panelCd.style.display = isSw ? 'none' : 'block';
    }

    tabSw.addEventListener('click', () => switchTab('sw'));
    tabCd.addEventListener('click', () => switchTab('cd'));

    // ========== SOUND ENGINE ==========
    let audioCtx = null;
    function playTone(type) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        const playNote = (freq, start, dur, wave, vol) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = wave || 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(vol || 0.25, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(start);
          osc.stop(start + dur);
        };

        if (type === 'beep') {
          [0, 0.22, 0.44].forEach((d) => playNote(880, now + d, 0.16, 'square', 0.15));
        } else if (type === 'bell') {
          playNote(1046.5, now, 0.85, 'triangle', 0.35);
          playNote(1567.98, now + 0.12, 0.75, 'sine', 0.2);
        } else {
          playNote(523.25, now, 0.35, 'sine', 0.28);
          playNote(659.25, now + 0.18, 0.4, 'sine', 0.28);
          playNote(783.99, now + 0.36, 0.55, 'sine', 0.3);
        }
      } catch {}
    }

    // ========== STOPWATCH ==========
    const swDisplay = document.getElementById('swDisplay');
    const swStateBadge = document.getElementById('swStateBadge');
    const swMsChk = document.getElementById('swMsCheck');
    const swStartBtn = document.getElementById('swStartBtn');
    const swLapBtn = document.getElementById('swLapBtn');
    const swResetBtn = document.getElementById('swResetBtn');
    const swLapList = document.getElementById('swLapList');
    const swCopyLapsBtn = document.getElementById('swCopyLapsBtn');
    const swCsvLapsBtn = document.getElementById('swCsvLapsBtn');
    const swStatCount = document.getElementById('swStatCount');
    const swStatFast = document.getElementById('swStatFast');
    const swStatAvg = document.getElementById('swStatAvg');
    const swStatSlow = document.getElementById('swStatSlow');

    let swRunning = false;
    let swStartTime = 0;
    let swElapsed = 0;
    let swTimerId = null;
    let swLaps = [];

    function formatSw(ms, showMs) {
      const totalSecs = Math.floor(ms / 1000);
      const hrs = Math.floor(totalSecs / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;
      const base = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      if (!showMs) return base;
      const cs = Math.floor((ms % 1000) / 10);
      return `${base}.${String(cs).padStart(2, '0')}`;
    }

    function updateSwUI(ms) {
      const showMs = swMsChk ? swMsChk.checked : true;
      const txt = formatSw(ms, showMs);
      if (swDisplay) swDisplay.textContent = txt;
      if (swRunning && titleSyncChk && titleSyncChk.checked && activeTab === 'sw') {
        document.title = `${formatSw(ms, false)} — Stopwatch | Toolswick`;
      }
    }

    function renderLaps() {
      if (swStatCount) swStatCount.textContent = String(swLaps.length);
      if (!swLaps.length) {
        if (swStatFast) swStatFast.textContent = '--:--';
        if (swStatAvg) swStatAvg.textContent = '--:--';
        if (swStatSlow) swStatSlow.textContent = '--:--';
        if (swLapList) {
          swLapList.innerHTML = '<div style="color:var(--muted);padding:12px;text-align:center;">No laps recorded yet. Click Start then press Lap (or L).</div>';
        }
        return;
      }

      const diffs = swLaps.map((l) => l.diff);
      const minDiff = Math.min(...diffs);
      const maxDiff = Math.max(...diffs);
      const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;

      if (swStatFast) swStatFast.textContent = formatSw(minDiff, true);
      if (swStatAvg) swStatAvg.textContent = formatSw(avgDiff, true);
      if (swStatSlow) swStatSlow.textContent = formatSw(maxDiff, true);

      let html = '';
      for (let i = swLaps.length - 1; i >= 0; i--) {
        const l = swLaps[i];
        let badge = '';
        if (swLaps.length > 1) {
          if (l.diff === minDiff) badge = '<span class="pill ok">Fastest</span>';
          else if (l.diff === maxDiff) badge = '<span class="pill bad">Slowest</span>';
        }
        html += `<div class="tk-list-item">
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="min-width:58px;">Lap ${l.num}</strong>
            ${badge}
          </div>
          <div style="display:flex;align-items:center;gap:16px;font-family:var(--mono);font-size:13px;">
            <span style="color:var(--pri);font-weight:700;">+${formatSw(l.diff, true)}</span>
            <span style="color:var(--muted);">${formatSw(l.total, true)}</span>
          </div>
        </div>`;
      }
      if (swLapList) swLapList.innerHTML = html;
    }

    function swTick() {
      if (!swRunning) return;
      const now = performance.now();
      const total = swElapsed + (now - swStartTime);
      updateSwUI(total);
      swTimerId = requestAnimationFrame(swTick);
    }

    function toggleStopwatch() {
      if (!swRunning) {
        swRunning = true;
        swStartTime = performance.now();
        if (swStartBtn) swStartBtn.textContent = 'Pause';
        if (swStateBadge) { swStateBadge.textContent = 'Running'; swStateBadge.className = 'pill ok'; }
        if (swLapBtn) swLapBtn.disabled = false;
        swTick();
      } else {
        swRunning = false;
        cancelAnimationFrame(swTimerId);
        swElapsed += performance.now() - swStartTime;
        if (swStartBtn) swStartBtn.textContent = 'Resume';
        if (swStateBadge) { swStateBadge.textContent = 'Paused'; swStateBadge.className = 'pill warn'; }
        if (swLapBtn) swLapBtn.disabled = true;
        document.title = baseTitle;
      }
    }

    function recordLap() {
      if (!swRunning) return;
      const total = swElapsed + (performance.now() - swStartTime);
      const prev = swLaps.length ? swLaps[swLaps.length - 1].total : 0;
      swLaps.push({ num: swLaps.length + 1, total, diff: total - prev });
      renderLaps();
    }

    function resetStopwatch() {
      swRunning = false;
      cancelAnimationFrame(swTimerId);
      swElapsed = 0;
      swLaps = [];
      updateSwUI(0);
      renderLaps();
      if (swStartBtn) swStartBtn.textContent = 'Start';
      if (swStateBadge) { swStateBadge.textContent = 'Ready'; swStateBadge.className = 'pill ok'; }
      if (swLapBtn) swLapBtn.disabled = true;
      document.title = baseTitle;
    }

    if (swStartBtn) swStartBtn.addEventListener('click', toggleStopwatch);
    if (swLapBtn) swLapBtn.addEventListener('click', recordLap);
    if (swResetBtn) swResetBtn.addEventListener('click', resetStopwatch);
    if (swMsChk) {
      swMsChk.addEventListener('change', () => {
        const cur = swRunning ? swElapsed + (performance.now() - swStartTime) : swElapsed;
        updateSwUI(cur);
      });
    }

    if (swCopyLapsBtn) {
      swCopyLapsBtn.addEventListener('click', () => {
        if (!swLaps.length) {
          if (window.TK && TK.toast) TK.toast('No laps recorded yet', 'info');
          return;
        }
        const text = swLaps.map((l) => `Lap ${l.num}: +${formatSw(l.diff, true)} (Total ${formatSw(l.total, true)})`).join('\n');
        if (window.TK && TK.copyText) TK.copyText(text, 'Laps');
      });
    }

    if (swCsvLapsBtn) {
      swCsvLapsBtn.addEventListener('click', () => {
        if (!swLaps.length) {
          if (window.TK && TK.toast) TK.toast('No laps recorded yet', 'info');
          return;
        }
        const rows = ['Lap,Split,Total', ...swLaps.map((l) => `${l.num},${formatSw(l.diff, true)},${formatSw(l.total, true)}`)];
        const blob = new Blob([rows.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'stopwatch-laps.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (window.TK && TK.toast) TK.toast('Exported CSV laps', 'success');
      });
    }

    // ========== COUNTDOWN TIMER ==========
    const cdDisplay = document.getElementById('cdDisplay');
    const cdProgressBar = document.getElementById('cdProgressBar');
    const cdHours = document.getElementById('cdHours');
    const cdMins = document.getElementById('cdMins');
    const cdSecs = document.getElementById('cdSecs');
    const cdStartBtn = document.getElementById('cdStartBtn');
    const cdPlus1Btn = document.getElementById('cdPlus1Btn');
    const cdResetBtn = document.getElementById('cdResetBtn');
    const cdSoundChk = document.getElementById('cdSoundCheck');
    const cdSoundType = document.getElementById('cdSoundType');
    const cdTestSoundBtn = document.getElementById('cdTestSoundBtn');
    const cdLoopChk = document.getElementById('cdLoopCheck');
    const cdDoneBanner = document.getElementById('cdDoneBanner');
    const cdDismissBtn = document.getElementById('cdDismissBtn');
    const presetBtns = document.querySelectorAll('.cd-preset-btn');

    let cdTotalSecs = 300;
    let cdRemainingSecs = 300;
    let cdRunning = false;
    let cdEndTimestamp = 0;
    let cdInterval = null;

    function formatCd(s) {
      const tot = Math.max(0, Math.ceil(s));
      const h = Math.floor(tot / 3600);
      const m = Math.floor((tot % 3600) / 60);
      const sec = tot % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }

    function readInputsToSecs() {
      const h = Math.max(0, parseInt(cdHours && cdHours.value ? cdHours.value : '0', 10) || 0);
      const m = Math.max(0, parseInt(cdMins && cdMins.value ? cdMins.value : '0', 10) || 0);
      const s = Math.max(0, parseInt(cdSecs && cdSecs.value ? cdSecs.value : '0', 10) || 0);
      return h * 3600 + m * 60 + s;
    }

    function updateCdUI() {
      const txt = formatCd(cdRemainingSecs);
      if (cdDisplay) cdDisplay.textContent = txt;
      if (cdProgressBar) {
        const pct = cdTotalSecs > 0 ? Math.max(0, Math.min(100, (cdRemainingSecs / cdTotalSecs) * 100)) : 0;
        cdProgressBar.style.width = `${pct}%`;
        cdProgressBar.style.background = pct <= 10 ? 'var(--bad)' : pct <= 25 ? 'var(--warn)' : 'var(--ok)';
      }
      if (cdRunning && titleSyncChk && titleSyncChk.checked && activeTab === 'cd') {
        document.title = `${txt} — Timer | Toolswick`;
      }
    }

    function setDurationSecs(secs) {
      cdRunning = false;
      clearInterval(cdInterval);
      cdTotalSecs = Math.max(1, secs);
      cdRemainingSecs = cdTotalSecs;
      if (cdHours) cdHours.value = String(Math.floor(cdTotalSecs / 3600));
      if (cdMins) cdMins.value = String(Math.floor((cdTotalSecs % 3600) / 60));
      if (cdSecs) cdSecs.value = String(cdTotalSecs % 60);
      if (cdStartBtn) cdStartBtn.textContent = 'Start';
      if (cdDoneBanner) cdDoneBanner.style.display = 'none';
      document.title = baseTitle;
      updateCdUI();
    }

    function startCountdown() {
      if (cdDoneBanner) cdDoneBanner.style.display = 'none';
      if (!cdRunning) {
        if (cdRemainingSecs <= 0) {
          cdTotalSecs = readInputsToSecs();
          cdRemainingSecs = cdTotalSecs;
        }
        if (cdRemainingSecs <= 0) return;

        cdRunning = true;
        cdEndTimestamp = Date.now() + cdRemainingSecs * 1000;
        if (cdStartBtn) cdStartBtn.textContent = 'Pause';

        clearInterval(cdInterval);
        cdInterval = setInterval(() => {
          const left = Math.ceil((cdEndTimestamp - Date.now()) / 1000);
          if (left <= 0) {
            cdRemainingSecs = 0;
            updateCdUI();
            if (cdSoundChk && cdSoundChk.checked) {
              playTone(cdSoundType ? cdSoundType.value : 'chime');
            }
            if (cdLoopChk && cdLoopChk.checked) {
              cdRemainingSecs = cdTotalSecs;
              cdEndTimestamp = Date.now() + cdTotalSecs * 1000;
              updateCdUI();
            } else {
              cdRunning = false;
              clearInterval(cdInterval);
              if (cdStartBtn) cdStartBtn.textContent = 'Start';
              if (cdDoneBanner) cdDoneBanner.style.display = 'flex';
              document.title = baseTitle;
              if (window.TK && TK.toast) TK.toast("Time's up!", 'info');
            }
          } else {
            cdRemainingSecs = left;
            updateCdUI();
          }
        }, 200);
      } else {
        cdRunning = false;
        clearInterval(cdInterval);
        cdRemainingSecs = Math.max(0, Math.ceil((cdEndTimestamp - Date.now()) / 1000));
        if (cdStartBtn) cdStartBtn.textContent = 'Resume';
        document.title = baseTitle;
      }
    }

    if (cdStartBtn) cdStartBtn.addEventListener('click', startCountdown);
    if (cdResetBtn) {
      cdResetBtn.addEventListener('click', () => {
        const secs = readInputsToSecs() || 300;
        setDurationSecs(secs);
      });
    }
    if (cdPlus1Btn) {
      cdPlus1Btn.addEventListener('click', () => {
        if (cdRunning) {
          cdEndTimestamp += 60000;
          cdTotalSecs += 60;
          cdRemainingSecs += 60;
        } else {
          const next = readInputsToSecs() + 60;
          setDurationSecs(next);
        }
        updateCdUI();
      });
    }
    if (cdTestSoundBtn) {
      cdTestSoundBtn.addEventListener('click', () => playTone(cdSoundType ? cdSoundType.value : 'chime'));
    }
    if (cdDismissBtn && cdDoneBanner) {
      cdDismissBtn.addEventListener('click', () => {
        cdDoneBanner.style.display = 'none';
      });
    }

    [cdHours, cdMins, cdSecs].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener('input', () => {
        if (!cdRunning) {
          cdTotalSecs = Math.max(0, readInputsToSecs());
          cdRemainingSecs = cdTotalSecs;
          updateCdUI();
        }
      });
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        presetBtns.forEach((b) => b.classList.toggle('on', b === btn));
        const secs = btn.dataset.secs
          ? parseInt(btn.dataset.secs, 10)
          : (parseInt(btn.dataset.mins || '5', 10) || 5) * 60;
        setDurationSecs(secs);
      });
    });

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (activeTab === 'sw') {
        if (e.code === 'Space') {
          e.preventDefault();
          toggleStopwatch();
        } else if (e.key === 'l' || e.key === 'L') {
          recordLap();
        } else if (e.key === 'r' || e.key === 'R') {
          resetStopwatch();
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        startCountdown();
      }
    });

    updateSwUI(0);
    renderLaps();
    updateCdUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
