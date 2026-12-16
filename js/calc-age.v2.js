(function () {
  var $ = TK.$;
  var today = TK.todayCalendarDate().toISOString().split("T")[0];
  $("#asof").value = today;
  $("#dob").max = today;
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function calc() {
    var b = TK.calendarDate($("#dob").value), t = TK.calendarDate($("#asof").value), out = $("#ageOut");
    if (!b || !t) { out.innerHTML = '<p class="hint">Enter a date of birth to see the result.</p>'; return; }
    if (b > t) { out.innerHTML = '<p class="hint">The date of birth is after the "age at" date.</p>'; return; }
    var duration = TK.calendarDuration(b, t);
    var y = Math.floor(duration.months / 12), m = duration.months % 12, d = duration.days;
    var days = Math.round((t - b) / 86400000);
    var birthdayMonths = (t.getUTCFullYear() - b.getUTCFullYear()) * 12;
    var next = TK.addCalendarMonths(b, birthdayMonths);
    if (next < t) next = TK.addCalendarMonths(b, birthdayMonths + 12);
    var until = Math.round((next - t) / 86400000);
    var wd = next.toLocaleDateString(undefined, { weekday: "long", timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
    out.innerHTML = '<p class="big">' + plural(y, "year") + ", " + plural(m, "month") + ", " + plural(d, "day") + "</p>" +
      '<dl class="stats"><div><dt>Total days</dt><dd>' + days.toLocaleString() + '</dd></div><div><dt>Total weeks</dt><dd>' + Math.floor(days / 7).toLocaleString() +
      '</dd></div><div><dt>Total months</dt><dd>' + (y * 12 + m).toLocaleString() + '</dd></div><div><dt>Next birthday</dt><dd>' +
      (until === 0 ? "Today" : plural(until, "day")) + '</dd></div></dl><p class="hint">Next birthday falls on ' + TK.esc(wd) + ".</p>";
  }
  $("#dob").addEventListener("input", calc); $("#asof").addEventListener("input", calc);
  calc();
})();
