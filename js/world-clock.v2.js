/**
 * World Clock & Meeting Planner (Toolswick Ticketing Desk Edition)
 * Live multi-timezone grid, 12h/24h toggle, custom city list, hour scrubber & meeting exporter.
 */
(function () {
  const CITY_CATALOG = [
    { id: 'local', city: 'Local Time', region: 'Your Device', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
    { id: 'utc', city: 'UTC / GMT', region: 'Coordinated Universal', tz: 'UTC' },
    { id: 'nyc', city: 'New York', region: 'USA (EST/EDT)', tz: 'America/New_York' },
    { id: 'chi', city: 'Chicago', region: 'USA (CST/CDT)', tz: 'America/Chicago' },
    { id: 'la', city: 'Los Angeles', region: 'USA (PST/PDT)', tz: 'America/Los_Angeles' },
    { id: 'tor', city: 'Toronto', region: 'Canada', tz: 'America/Toronto' },
    { id: 'mex', city: 'Mexico City', region: 'Mexico', tz: 'America/Mexico_City' },
    { id: 'sao', city: 'Sao Paulo', region: 'Brazil', tz: 'America/Sao_Paulo' },
    { id: 'lon', city: 'London', region: 'UK (GMT/BST)', tz: 'Europe/London' },
    { id: 'par', city: 'Paris', region: 'France (CET)', tz: 'Europe/Paris' },
    { id: 'ber', city: 'Berlin', region: 'Germany (CET)', tz: 'Europe/Berlin' },
    { id: 'ams', city: 'Amsterdam', region: 'Netherlands', tz: 'Europe/Amsterdam' },
    { id: 'mad', city: 'Madrid', region: 'Spain', tz: 'Europe/Madrid' },
    { id: 'zur', city: 'Zurich', region: 'Switzerland', tz: 'Europe/Zurich' },
    { id: 'ist', city: 'Istanbul', region: 'Turkey', tz: 'Europe/Istanbul' },
    { id: 'cai', city: 'Cairo', region: 'Egypt', tz: 'Africa/Cairo' },
    { id: 'jnb', city: 'Johannesburg', region: 'South Africa', tz: 'Africa/Johannesburg' },
    { id: 'ruh', city: 'Riyadh', region: 'Saudi Arabia', tz: 'Asia/Riyadh' },
    { id: 'dxb', city: 'Dubai', region: 'UAE (GST)', tz: 'Asia/Dubai' },
    { id: 'khi', city: 'Karachi', region: 'Pakistan (PKT)', tz: 'Asia/Karachi' },
    { id: 'del', city: 'New Delhi', region: 'India (IST)', tz: 'Asia/Kolkata' },
    { id: 'dac', city: 'Dhaka', region: 'Bangladesh', tz: 'Asia/Dhaka' },
    { id: 'bkk', city: 'Bangkok', region: 'Thailand', tz: 'Asia/Bangkok' },
    { id: 'jkt', city: 'Jakarta', region: 'Indonesia', tz: 'Asia/Jakarta' },
    { id: 'sin', city: 'Singapore', region: 'Singapore (SGT)', tz: 'Asia/Singapore' },
    { id: 'hkg', city: 'Hong Kong', region: 'Hong Kong', tz: 'Asia/Hong_Kong' },
    { id: 'sha', city: 'Shanghai', region: 'China', tz: 'Asia/Shanghai' },
    { id: 'sel', city: 'Seoul', region: 'South Korea', tz: 'Asia/Seoul' },
    { id: 'tyo', city: 'Tokyo', region: 'Japan (JST)', tz: 'Asia/Tokyo' },
    { id: 'syd', city: 'Sydney', region: 'Australia', tz: 'Australia/Sydney' },
    { id: 'akl', city: 'Auckland', region: 'New Zealand', tz: 'Pacific/Auckland' },
  ];

  const DEFAULT_IDS = ['local', 'nyc', 'lon', 'dxb', 'khi', 'tyo', 'syd', 'la', 'utc'];
  const STORAGE_KEY = 'toolswick_wc_cities_v1';

  function loadSelectedIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) {
        const valid = raw.filter((id) => CITY_CATALOG.some((c) => c.id === id));
        if (valid.length) return valid;
      }
    } catch {}
    return [...DEFAULT_IDS];
  }

  function saveSelectedIds(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {}
  }

  function getZoneOffsetMinutes(dateObj, timeZone) {
    try {
      const utcDate = new Date(dateObj.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(dateObj.toLocaleString('en-US', { timeZone }));
      return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
    } catch {
      return 0;
    }
  }

  function getZoneDateTimeParts(dateObj, timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(dateObj);
      const map = {};
      parts.forEach((p) => {
        if (p.type !== 'literal') map[p.type] = p.value;
      });
      const h = map.hour === '24' ? '00' : map.hour;
      return {
        ymd: `${map.year}-${map.month}-${map.day}`,
        hm: `${h}:${map.minute}`,
        hour24: parseInt(h, 10) || 0,
        minute: parseInt(map.minute, 10) || 0,
      };
    } catch {
      return { ymd: '2026-01-01', hm: '00:00', hour24: 0, minute: 0 };
    }
  }

  function wallTimeToDate(dateStr, timeStr, timeZone) {
    const [y, m, d] = (dateStr || '').split('-').map((n) => parseInt(n, 10));
    const [hh, mm] = (timeStr || '00:00').split(':').map((n) => parseInt(n, 10));
    if (!y || !m || !d) return new Date();
    const roughUtc = Date.UTC(y, m - 1, d, hh || 0, mm || 0, 0);
    let candidate = new Date(roughUtc);
    const off1 = getZoneOffsetMinutes(candidate, timeZone);
    candidate = new Date(roughUtc - off1 * 60000);
    const off2 = getZoneOffsetMinutes(candidate, timeZone);
    if (off2 !== off1) candidate = new Date(roughUtc - off2 * 60000);
    return candidate;
  }

  function formatDiff(diffMins) {
    if (Math.abs(diffMins) < 1) return 'Same time';
    const sign = diffMins > 0 ? '+' : '-';
    const abs = Math.abs(diffMins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return m ? `${sign}${h}h ${m}m` : `${sign}${h}h`;
  }

  function statusForHour(hour24) {
    if (hour24 >= 9 && hour24 < 18) return { label: 'Work hours', cls: 'pill ok' };
    if ((hour24 >= 7 && hour24 < 9) || (hour24 >= 18 && hour24 < 22)) return { label: 'Day / Eve', cls: 'pill warn' };
    return { label: 'Night', cls: 'pill' };
  }

  function init() {
    const grid = document.getElementById('worldClockGrid');
    const modeLiveBtn = document.getElementById('worldClockLiveBtn');
    const modePlanBtn = document.getElementById('worldClockPlanBtn');
    const fmt12Btn = document.getElementById('worldFmt12');
    const fmt24Btn = document.getElementById('worldFmt24');
    const secCheck = document.getElementById('worldSecCheck');
    const addCitySel = document.getElementById('worldAddCitySel');
    const addCityBtn = document.getElementById('worldAddCityBtn');
    const resetCitiesBtn = document.getElementById('worldResetCitiesBtn');
    const copySchedBtn = document.getElementById('worldCopyScheduleBtn');
    const plannerBadge = document.getElementById('worldPlannerBadge');
    const planDateIn = document.getElementById('worldPlanDate');
    const planTimeIn = document.getElementById('worldPlanTime');
    const planZoneIn = document.getElementById('worldPlanZone');
    const hourSlider = document.getElementById('worldHourSlider');
    const sliderReadout = document.getElementById('worldSliderReadout');
    if (!grid) return;

    let selectedIds = loadSelectedIds();
    let isLive = true;
    let use12h = true;
    let showSec = secCheck ? secCheck.checked : true;
    let liveTimer = null;
    let currentRefDate = new Date();

    function populateSelectors() {
      const esc = (window.TK && TK.esc) ? TK.esc : (s) => String(s);
      if (planZoneIn) {
        const curVal = planZoneIn.value || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        planZoneIn.innerHTML = '';
        CITY_CATALOG.forEach((c) => {
          const opt = document.createElement('option');
          opt.value = c.tz;
          opt.textContent = `${c.city} (${c.region})`;
          planZoneIn.appendChild(opt);
        });
        if ([...planZoneIn.options].some((o) => o.value === curVal)) planZoneIn.value = curVal;
      }

      if (addCitySel) {
        addCitySel.innerHTML = '';
        const remaining = CITY_CATALOG.filter((c) => !selectedIds.includes(c.id));
        if (!remaining.length) {
          const opt = document.createElement('option');
          opt.value = '';
          opt.textContent = 'All cities added';
          addCitySel.appendChild(opt);
          addCitySel.disabled = true;
          if (addCityBtn) addCityBtn.disabled = true;
        } else {
          addCitySel.disabled = false;
          if (addCityBtn) addCityBtn.disabled = false;
          remaining.forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `${c.city} — ${c.region}`;
            addCitySel.appendChild(opt);
          });
        }
      }
    }

    function syncPlannerInputs(refDate) {
      const baseTz = (planZoneIn && planZoneIn.value) || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const parts = getZoneDateTimeParts(refDate, baseTz);
      if (planDateIn) planDateIn.value = parts.ymd;
      if (planTimeIn) planTimeIn.value = parts.hm;
      if (hourSlider) {
        const step = Math.round((parts.hour24 * 60 + parts.minute) / 15);
        hourSlider.value = String(Math.min(95, Math.max(0, step)));
      }
      if (sliderReadout) sliderReadout.textContent = `${parts.hm} (${baseTz.split('/').pop().replace(/_/g, ' ')})`;
    }

    function renderGrid(refDate) {
      currentRefDate = refDate;
      const baseTz = (planZoneIn && planZoneIn.value) || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const baseOffset = getZoneOffsetMinutes(refDate, baseTz);
      const activeCities = selectedIds.map((id) => CITY_CATALOG.find((c) => c.id === id)).filter(Boolean);

      let html = '';
      activeCities.forEach((loc, idx) => {
        let timeStr = '--:--';
        let dateStr = '';
        let hour24 = 12;
        try {
          timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: loc.tz,
            hour: '2-digit',
            minute: '2-digit',
            second: showSec ? '2-digit' : undefined,
            hour12: use12h,
          }).format(refDate);

          dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: loc.tz,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }).format(refDate);

          hour24 = getZoneDateTimeParts(refDate, loc.tz).hour24;
        } catch {}

        const zoneOffset = getZoneOffsetMinutes(refDate, loc.tz);
        const relStr = formatDiff(zoneOffset - baseOffset);
        const st = statusForHour(hour24);
        const isBase = loc.tz === baseTz || idx === 0 && !planZoneIn;

        html += `
          <div class="card-box" style="display:flex;flex-direction:column;justify-content:space-between;background:var(--card);border:1px solid ${isBase ? 'var(--pri)' : 'var(--line)'};">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <div style="font-weight:700;font-size:15px;color:var(--ink);">${loc.city}</div>
                <div style="font-size:12px;color:var(--muted);">${loc.region}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="${st.cls}">${st.label}</span>
                ${activeCities.length > 1 ? `<button type="button" class="btn ghost small wc-remove-btn" data-id="${loc.id}" title="Remove ${loc.city}" aria-label="Remove ${loc.city}" style="padding:2px 7px;min-height:24px;">×</button>` : ''}
              </div>
            </div>
            <div style="font-size:clamp(22px,2.4vw,28px);font-weight:800;font-family:var(--mono);font-variant-numeric:tabular-nums;margin:12px 0 8px;color:${isBase ? 'var(--pri)' : 'var(--ink)'};letter-spacing:-0.02em;">${timeStr}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--muted);border-top:1px solid var(--line);padding-top:8px;">
              <span>${dateStr} · <strong>${relStr}</strong></span>
              <button type="button" class="btn ghost small wc-base-btn" data-tz="${loc.tz}" style="padding:2px 8px;font-size:11px;min-height:24px;">${isBase ? 'Base TZ' : 'Set Base'}</button>
            </div>
          </div>`;
      });

      grid.innerHTML = html;

      grid.querySelectorAll('.wc-remove-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          selectedIds = selectedIds.filter((x) => x !== id);
          saveSelectedIds(selectedIds);
          populateSelectors();
          renderGrid(currentRefDate);
        });
      });

      grid.querySelectorAll('.wc-base-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (planZoneIn && btn.dataset.tz) {
            planZoneIn.value = btn.dataset.tz;
            if (isLive) {
              syncPlannerInputs(new Date());
              renderGrid(new Date());
            } else {
              updateFromPlanner();
            }
          }
        });
      });
    }

    function setModeUI(live) {
      isLive = live;
      if (modeLiveBtn) {
        modeLiveBtn.classList.toggle('on', live);
        modeLiveBtn.setAttribute('aria-selected', live ? 'true' : 'false');
      }
      if (modePlanBtn) {
        modePlanBtn.classList.toggle('on', !live);
        modePlanBtn.setAttribute('aria-selected', !live ? 'true' : 'false');
      }
      if (plannerBadge) {
        plannerBadge.textContent = live ? 'Live Reference' : 'Custom / Planned Time';
        plannerBadge.className = live ? 'pill ok' : 'pill warn';
      }
    }

    function startLive() {
      setModeUI(true);
      clearInterval(liveTimer);
      const tick = () => {
        const now = new Date();
        syncPlannerInputs(now);
        renderGrid(now);
      };
      tick();
      liveTimer = setInterval(tick, 1000);
    }

    function updateFromPlanner() {
      setModeUI(false);
      clearInterval(liveTimer);
      const baseTz = (planZoneIn && planZoneIn.value) || 'UTC';
      const target = wallTimeToDate(planDateIn ? planDateIn.value : '', planTimeIn ? planTimeIn.value : '', baseTz);
      if (sliderReadout && planTimeIn) {
        sliderReadout.textContent = `${planTimeIn.value || '00:00'} (${baseTz.split('/').pop().replace(/_/g, ' ')})`;
      }
      renderGrid(target);
    }

    if (modeLiveBtn) modeLiveBtn.addEventListener('click', () => startLive());
    if (modePlanBtn) modePlanBtn.addEventListener('click', () => updateFromPlanner());

    [fmt12Btn, fmt24Btn].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        use12h = btn === fmt12Btn;
        if (fmt12Btn) fmt12Btn.classList.toggle('on', use12h);
        if (fmt24Btn) fmt24Btn.classList.toggle('on', !use12h);
        renderGrid(isLive ? new Date() : currentRefDate);
      });
    });

    if (secCheck) {
      secCheck.addEventListener('change', () => {
        showSec = secCheck.checked;
        renderGrid(isLive ? new Date() : currentRefDate);
      });
    }

    if (addCityBtn && addCitySel) {
      addCityBtn.addEventListener('click', () => {
        const id = addCitySel.value;
        if (!id || selectedIds.includes(id)) return;
        selectedIds.push(id);
        saveSelectedIds(selectedIds);
        populateSelectors();
        renderGrid(isLive ? new Date() : currentRefDate);
        if (window.TK && TK.toast) TK.toast('City added to your board', 'success');
      });
    }

    if (resetCitiesBtn) {
      resetCitiesBtn.addEventListener('click', () => {
        selectedIds = [...DEFAULT_IDS];
        saveSelectedIds(selectedIds);
        populateSelectors();
        startLive();
        if (window.TK && TK.toast) TK.toast('Restored default cities', 'info');
      });
    }

    if (hourSlider) {
      hourSlider.addEventListener('input', () => {
        const minsTotal = (parseInt(hourSlider.value, 10) || 0) * 15;
        const hh = String(Math.floor(minsTotal / 60)).padStart(2, '0');
        const mm = String(minsTotal % 60).padStart(2, '0');
        if (planTimeIn) planTimeIn.value = `${hh}:${mm}`;
        updateFromPlanner();
      });
    }

    if (planDateIn) planDateIn.addEventListener('input', updateFromPlanner);
    if (planTimeIn) planTimeIn.addEventListener('input', updateFromPlanner);
    if (planZoneIn) {
      planZoneIn.addEventListener('change', () => {
        if (isLive) {
          const now = new Date();
          syncPlannerInputs(now);
          renderGrid(now);
        } else {
          updateFromPlanner();
        }
      });
    }

    if (copySchedBtn) {
      copySchedBtn.addEventListener('click', () => {
        const ref = isLive ? new Date() : currentRefDate;
        const activeCities = selectedIds.map((id) => CITY_CATALOG.find((c) => c.id === id)).filter(Boolean);
        const lines = activeCities.map((loc) => {
          const t = new Intl.DateTimeFormat('en-US', {
            timeZone: loc.tz,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: use12h,
          }).format(ref);
          return `${loc.city}: ${t}`;
        });
        const txt = lines.join('\n');
        if (window.TK && TK.copyText) TK.copyText(txt, 'Schedule');
      });
    }

    populateSelectors();
    startLive();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
