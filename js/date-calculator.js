// date-calculator.js - Pure client-side Date Difference & Calendar Calculator
(function () {
  'use strict';

  function init() {
    const tabDiff = document.getElementById('dateTabDiff');
    const tabAdd = document.getElementById('dateTabAdd');
    const panelDiff = document.getElementById('datePanelDiff');
    const panelAdd = document.getElementById('datePanelAdd');

    // Panel Diff
    const startEl = document.getElementById('dateStart');
    const endEl = document.getElementById('dateEnd');
    const incEndEl = document.getElementById('dateIncEnd');
    const resDays = document.getElementById('dateResDays');
    const resYMD = document.getElementById('dateResYMD');
    const resWeeks = document.getElementById('dateResWeeks');
    const resBizDays = document.getElementById('dateResBizDays');
    const resHours = document.getElementById('dateResHours');
    const todayStartBtn = document.getElementById('dateTodayStart');
    const todayEndBtn = document.getElementById('dateTodayEnd');

    // Panel Add/Sub
    const baseEl = document.getElementById('dateAddBase');
    const opEl = document.getElementById('dateAddOp'); // 'add' or 'sub'
    const addYEl = document.getElementById('dateAddY');
    const addMEl = document.getElementById('dateAddM');
    const addWEl = document.getElementById('dateAddW');
    const addDEl = document.getElementById('dateAddD');
    const addBizOnlyEl = document.getElementById('dateAddBizOnly');
    const resTargetDate = document.getElementById('dateResTargetDate');
    const resTargetDay = document.getElementById('dateResTargetDay');
    const todayBaseBtn = document.getElementById('dateTodayBase');

    function toISODate(date) {
      return date.toISOString().split('T')[0];
    }

    const today = TK.todayCalendarDate();
    const todayStr = toISODate(today);
    if (startEl && !startEl.value) startEl.value = todayStr;
    if (endEl && !endEl.value) endEl.value = toISODate(TK.addCalendarMonths(today, 1));
    if (baseEl && !baseEl.value) baseEl.value = todayStr;

    // Tab switching
    if (tabDiff && tabAdd) {
      tabDiff.addEventListener('click', () => {
        tabDiff.classList.add('active');
        tabAdd.classList.remove('active');
        if (panelDiff) panelDiff.style.display = 'block';
        if (panelAdd) panelAdd.style.display = 'none';
      });
      tabAdd.addEventListener('click', () => {
        tabAdd.classList.add('active');
        tabDiff.classList.remove('active');
        if (panelDiff) panelDiff.style.display = 'none';
        if (panelAdd) panelAdd.style.display = 'block';
      });
    }

    if (todayStartBtn) todayStartBtn.addEventListener('click', () => { startEl.value = todayStr; calcDiff(); });
    if (todayEndBtn) todayEndBtn.addEventListener('click', () => { endEl.value = todayStr; calcDiff(); });
    if (todayBaseBtn) todayBaseBtn.addEventListener('click', () => { baseEl.value = todayStr; calcAdd(); });

    function countBusinessDays(start, days) {
      let count = Math.floor(days / 7) * 5;
      for (let i = 0; i < days % 7; i++) {
        const weekday = (start.getUTCDay() + i) % 7;
        if (weekday > 0 && weekday < 6) count++;
      }
      return count;
    }

    function addBusinessDays(date, days, sign) {
      if (!days || !Number.isFinite(date.getTime())) return;
      // Step off a weekend first, then jump whole workweeks.
      while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
        date.setUTCDate(date.getUTCDate() + sign);
        if (date.getUTCDay() > 0 && date.getUTCDay() < 6) days--;
      }
      if (!days) return;
      const weeks = Math.floor((days - 1) / 5);
      date.setUTCDate(date.getUTCDate() + sign * weeks * 7);
      days -= weeks * 5;
      while (days > 0 && Number.isFinite(date.getTime())) {
        date.setUTCDate(date.getUTCDate() + sign);
        if (date.getUTCDay() > 0 && date.getUTCDay() < 6) days--;
      }
    }

    function calcDiff() {
      const d1 = TK.calendarDate(startEl.value);
      const d2 = TK.calendarDate(endEl.value);
      if (!d1 || !d2) {
        [resDays, resYMD, resWeeks, resBizDays, resHours].forEach(el => {
          if (el) el.textContent = '—';
        });
        return;
      }
      const early = d1 <= d2 ? d1 : d2;
      const late = new Date(d1 <= d2 ? d2 : d1);
      if (incEndEl && incEndEl.checked) late.setUTCDate(late.getUTCDate() + 1);
      const diffDays = Math.round((late - early) / 86400000);
      const duration = TK.calendarDuration(early, late);
      const years = Math.floor(duration.months / 12);
      const months = duration.months % 12;
      const days = duration.days;
      const weeks = Math.floor(diffDays / 7);
      const remDays = diffDays % 7;
      const bizDays = countBusinessDays(early, diffDays);

      if (resDays) resDays.textContent = diffDays.toLocaleString() + ' days';
      if (resYMD) resYMD.textContent = years + (years === 1 ? ' yr, ' : ' yrs, ') + months + (months === 1 ? ' mo, ' : ' mos, ') + days + (days === 1 ? ' day' : ' days');
      if (resWeeks) resWeeks.textContent = weeks + (weeks === 1 ? ' week' : ' weeks') + ' + ' + remDays + (remDays === 1 ? ' day' : ' days');
      if (resBizDays) resBizDays.textContent = bizDays.toLocaleString() + (bizDays === 1 ? ' business day' : ' business days');
      if (resHours) resHours.textContent = (diffDays * 24).toLocaleString() + ' hours';
    }

    function readOffset(input) {
      return input ? Math.max(0, Math.trunc(Number(input.value) || 0)) : 0;
    }

    function calcAdd() {
      const base = baseEl && TK.calendarDate(baseEl.value);
      if (!base) {
        if (resTargetDate) resTargetDate.textContent = 'Choose a base date.';
        if (resTargetDay) resTargetDay.textContent = '—';
        return;
      }
      const sign = opEl && opEl.value === 'sub' ? -1 : 1;
      const months = readOffset(addYEl) * 12 + readOffset(addMEl);
      const weeks = readOffset(addWEl);
      const days = readOffset(addDEl);
      const target = TK.addCalendarMonths(base, sign * months);

      if (addBizOnlyEl && addBizOnlyEl.checked) {
        addBusinessDays(target, weeks * 5 + days, sign);
      } else {
        target.setUTCDate(target.getUTCDate() + sign * (weeks * 7 + days));
      }
      const valid = Number.isFinite(target.getTime());
      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' };
      if (resTargetDate) resTargetDate.textContent = valid ? target.toLocaleDateString('en-US', options) : 'Date is outside the supported range.';
      if (resTargetDay) resTargetDay.textContent = valid ? toISODate(target) : '—';
    }

    [startEl, endEl, incEndEl].forEach(el => {
      if (el) el.addEventListener('input', calcDiff);
      if (el) el.addEventListener('change', calcDiff);
    });

    [baseEl, opEl, addYEl, addMEl, addWEl, addDEl, addBizOnlyEl].forEach(el => {
      if (el) el.addEventListener('input', calcAdd);
      if (el) el.addEventListener('change', calcAdd);
    });

    calcDiff();
    calcAdd();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
