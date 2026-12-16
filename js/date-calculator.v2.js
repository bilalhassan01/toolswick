// date-calculator.v2.js - Date Difference, Duration Arithmetic & Calendar Info
(function () {
  "use strict";

  function toISODate(d) {
    return d.toISOString().split("T")[0];
  }

  function isWeekend(dayOfWeek, rule) {
    if (rule === "fri_sat") return dayOfWeek === 5 || dayOfWeek === 6;
    return dayOfWeek === 0 || dayOfWeek === 6;
  }

  function countBusinessDays(start, totalDays, rule) {
    var fullWeeks = Math.floor(totalDays / 7) * 5;
    var extra = 0;
    for (var i = 0; i < totalDays % 7; i++) {
      var dow = (start.getUTCDay() + i) % 7;
      if (!isWeekend(dow, rule)) extra++;
    }
    return fullWeeks + extra;
  }

  function addBusinessDays(date, days, sign, rule) {
    var rem = days;
    while (rem > 0 && Number.isFinite(date.getTime())) {
      date.setUTCDate(date.getUTCDate() + sign);
      if (!isWeekend(date.getUTCDay(), rule)) rem--;
    }
  }

  function isoWeekNumber(dateUtc) {
    var d = new Date(Date.UTC(dateUtc.getUTCFullYear(), dateUtc.getUTCMonth(), dateUtc.getUTCDate()));
    var dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function init() {
    var tabs = [
      [document.getElementById("dateTabDiff"), document.getElementById("datePanelDiff")],
      [document.getElementById("dateTabAdd"), document.getElementById("datePanelAdd")],
      [document.getElementById("dateTabInfo"), document.getElementById("datePanelInfo")]
    ];
    var activeTab = 0;
    tabs.forEach(function (pair, i) {
      if (!pair[0]) return;
      pair[0].addEventListener("click", function () {
        activeTab = i;
        tabs.forEach(function (p, j) {
          if (p[0]) p[0].classList.toggle("on", j === i);
          if (p[1]) p[1].style.display = j === i ? "block" : "none";
        });
      });
    });

    var startEl = document.getElementById("dateStart");
    var endEl = document.getElementById("dateEnd");
    var incEndEl = document.getElementById("dateIncEnd");
    var ruleEl = document.getElementById("dateWeekendRule");
    var resDays = document.getElementById("dateResDays");
    var resYMD = document.getElementById("dateResYMD");
    var resWeeks = document.getElementById("dateResWeeks");
    var resBizDays = document.getElementById("dateResBizDays");
    var resWeekendDays = document.getElementById("dateResWeekendDays");
    var resHours = document.getElementById("dateResHours");

    var baseEl = document.getElementById("dateAddBase");
    var opEl = document.getElementById("dateAddOp");
    var addYEl = document.getElementById("dateAddY");
    var addMEl = document.getElementById("dateAddM");
    var addWEl = document.getElementById("dateAddW");
    var addDEl = document.getElementById("dateAddD");
    var addBizOnlyEl = document.getElementById("dateAddBizOnly");
    var resTargetDate = document.getElementById("dateResTargetDate");
    var resTargetDay = document.getElementById("dateResTargetDay");
    var resTargetRel = document.getElementById("dateResTargetRel");

    var infoIn = document.getElementById("dateInfoInput");
    var infoDow = document.getElementById("dateInfoDow");
    var infoWeek = document.getElementById("dateInfoWeek");
    var infoDoy = document.getElementById("dateInfoDoy");
    var infoQuarter = document.getElementById("dateInfoQuarter");

    var today = TK.todayCalendarDate();
    var todayStr = toISODate(today);
    if (startEl && !startEl.value) startEl.value = todayStr;
    if (endEl && !endEl.value) endEl.value = toISODate(TK.addCalendarMonths(today, 1));
    if (baseEl && !baseEl.value) baseEl.value = todayStr;
    if (infoIn && !infoIn.value) infoIn.value = todayStr;

    function calcDiff() {
      var d1 = TK.calendarDate(startEl.value);
      var d2 = TK.calendarDate(endEl.value);
      if (!d1 || !d2) {
        [resDays, resYMD, resWeeks, resBizDays, resWeekendDays, resHours].forEach(function (el) {
          if (el) el.textContent = "--";
        });
        return;
      }
      var rule = ruleEl ? ruleEl.value : "sat_sun";
      var early = d1 <= d2 ? d1 : d2;
      var late = new Date((d1 <= d2 ? d2 : d1).getTime());
      if (incEndEl && incEndEl.checked) late.setUTCDate(late.getUTCDate() + 1);

      var diffDays = Math.round((late - early) / 86400000);
      var dur = TK.calendarDuration(early, late);
      var yrs = Math.floor(dur.months / 12);
      var mos = dur.months % 12;
      var weeks = Math.floor(diffDays / 7);
      var remDays = diffDays % 7;
      var bizDays = countBusinessDays(early, diffDays, rule);
      var wkndDays = diffDays - bizDays;

      if (resDays) resDays.textContent = diffDays.toLocaleString() + (diffDays === 1 ? " day" : " days");
      if (resYMD) resYMD.textContent = yrs + "y " + mos + "m " + dur.days + "d";
      if (resWeeks) resWeeks.textContent = weeks + "w + " + remDays + "d";
      if (resBizDays) resBizDays.textContent = bizDays.toLocaleString() + " days";
      if (resWeekendDays) resWeekendDays.textContent = wkndDays.toLocaleString() + " days";
      if (resHours) resHours.textContent = (diffDays * 24).toLocaleString() + " hrs (" + (diffDays * 1440).toLocaleString() + " min)";
    }

    function readInt(el) {
      return el ? Math.max(0, Math.trunc(Number(el.value) || 0)) : 0;
    }

    function calcAdd() {
      var base = baseEl && TK.calendarDate(baseEl.value);
      if (!base) {
        if (resTargetDate) resTargetDate.textContent = "Choose a base date";
        if (resTargetDay) resTargetDay.textContent = "--";
        if (resTargetRel) resTargetRel.textContent = "--";
        return;
      }
      var rule = ruleEl ? ruleEl.value : "sat_sun";
      var sign = opEl && opEl.value === "sub" ? -1 : 1;
      var target = TK.addCalendarMonths(base, sign * (readInt(addYEl) * 12 + readInt(addMEl)));
      var extraDays = readInt(addWEl) * (addBizOnlyEl && addBizOnlyEl.checked ? 5 : 7) + readInt(addDEl);
      if (addBizOnlyEl && addBizOnlyEl.checked) addBusinessDays(target, extraDays, sign, rule);
      else target.setUTCDate(target.getUTCDate() + sign * extraDays);

      var ok = Number.isFinite(target.getTime());
      if (resTargetDate) {
        resTargetDate.textContent = ok
          ? target.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
          : "Out of range";
      }
      if (resTargetDay) resTargetDay.textContent = ok ? "ISO: " + toISODate(target) : "--";
      if (resTargetRel && ok) {
        var delta = Math.round((target - today) / 86400000);
        resTargetRel.textContent = delta === 0 ? "Today" : (delta > 0 ? delta + " days from today" : Math.abs(delta) + " days ago");
      }
    }

    function calcInfo() {
      var d = infoIn && TK.calendarDate(infoIn.value);
      if (!d) return;
      var yr = d.getUTCFullYear();
      var leap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      var totalYearDays = leap ? 366 : 365;
      var startYr = new Date(Date.UTC(yr, 0, 1));
      var doy = Math.floor((d - startYr) / 86400000) + 1;
      var qtr = Math.floor(d.getUTCMonth() / 3) + 1;

      if (infoDow) infoDow.textContent = d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
      if (infoWeek) infoWeek.textContent = "Week " + isoWeekNumber(d);
      if (infoDoy) infoDoy.textContent = doy + " / " + totalYearDays;
      if (infoQuarter) infoQuarter.textContent = "Q" + qtr + " · " + (leap ? "Leap Year" : "Common Year");
    }

    var todayStartBtn = document.getElementById("dateTodayStart");
    var todayEndBtn = document.getElementById("dateTodayEnd");
    var swapBtn = document.getElementById("dateSwapBtn");
    var todayBaseBtn = document.getElementById("dateTodayBase");
    var infoTodayBtn = document.getElementById("dateInfoTodayBtn");

    if (todayStartBtn) todayStartBtn.addEventListener("click", function () { startEl.value = todayStr; calcDiff(); });
    if (todayEndBtn) todayEndBtn.addEventListener("click", function () { endEl.value = todayStr; calcDiff(); });
    if (todayBaseBtn) todayBaseBtn.addEventListener("click", function () { baseEl.value = todayStr; calcAdd(); });
    if (infoTodayBtn) infoTodayBtn.addEventListener("click", function () { infoIn.value = todayStr; calcInfo(); });

    if (swapBtn) {
      swapBtn.addEventListener("click", function () {
        var tmp = startEl.value;
        startEl.value = endEl.value;
        endEl.value = tmp;
        calcDiff();
      });
    }

    var quickRanges = document.getElementById("dateQuickRanges");
    if (quickRanges) {
      quickRanges.addEventListener("click", function (e) {
        var c = e.target.closest(".chip");
        if (!c || !startEl || !endEl) return;
        var base = TK.calendarDate(startEl.value) || today;
        var days = c.getAttribute("data-days");
        var spec = c.getAttribute("data-special");
        var target = new Date(base.getTime());
        if (days) {
          target.setUTCDate(target.getUTCDate() + parseInt(days, 10));
        } else if (spec === "eom") {
          target = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0));
        } else if (spec === "eoy") {
          target = new Date(Date.UTC(base.getUTCFullYear(), 11, 31));
        }
        endEl.value = toISODate(target);
        calcDiff();
      });
    }

    [startEl, endEl, incEndEl, ruleEl].forEach(function (el) {
      if (el) { el.addEventListener("input", calcDiff); el.addEventListener("change", calcDiff); }
    });
    [baseEl, opEl, addYEl, addMEl, addWEl, addDEl, addBizOnlyEl, ruleEl].forEach(function (el) {
      if (el) { el.addEventListener("input", calcAdd); el.addEventListener("change", calcAdd); }
    });
    if (infoIn) { infoIn.addEventListener("input", calcInfo); infoIn.addEventListener("change", calcInfo); }

    var copyBtn = document.getElementById("dateCopySummaryBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var out = "";
        if (activeTab === 0 && resDays) {
          out = startEl.value + " to " + endEl.value + ": " + resDays.textContent + " (" + resYMD.textContent + ", Business: " + resBizDays.textContent + ")";
        } else if (activeTab === 1 && resTargetDate) {
          out = "Target Date: " + resTargetDate.textContent + " (" + (resTargetDay ? resTargetDay.textContent : "") + ")";
        } else if (infoIn) {
          out = infoIn.value + ": " + (infoDow ? infoDow.textContent : "") + ", " + (infoWeek ? infoWeek.textContent : "") + ", " + (infoQuarter ? infoQuarter.textContent : "");
        }
        if (window.TK && TK.copyText) TK.copyText(out, "Date summary");
      });
    }

    calcDiff();
    calcAdd();
    calcInfo();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
