(function () {
  var $ = TK.$;
  function units() {
    var checked = TK.$('input[name="units"]:checked');
    return checked ? checked.value : "metric";
  }
  function sync() {
    var m = units() === "metric";
    $("#metricBox").hidden = !m;
    $("#imperialBox").hidden = m;
    calc();
  }
  function calc() {
    var m = units() === "metric", hM, kg;
    if (m) {
      hM = +$("#cm").value / 100;
      kg = +$("#kg").value;
    } else {
      hM = ((+$("#ft").value) * 12 + (+$("#inch").value)) * 0.0254;
      kg = (+$("#lb").value) * 0.45359237;
    }
    var out = $("#bmiOut");
    if (!out) return;
    if (!(hM > 0.5 && hM < 2.8 && kg > 10 && kg < 600)) {
      out.innerHTML = '<p class="hint">Enter your height and weight to see your BMI.</p>';
      return;
    }
    var stdEl = $("#bmiStandard");
    var isAsia = stdEl && stdEl.value === "asia";
    var hiCut = isAsia ? 23.0 : 25.0;
    var obCut = isAsia ? 25.0 : 30.0;

    var bmi = kg / (hM * hM), cat, cls;
    if (bmi < 18.5) { cat = "Underweight"; cls = "warn"; }
    else if (bmi < hiCut) { cat = "Healthy weight"; cls = "good"; }
    else if (bmi < obCut) { cat = "Overweight"; cls = "warn"; }
    else { cat = "Obesity range"; cls = "bad"; }

    var lo = 18.5 * hM * hM;
    var hi = (hiCut - 0.1) * hM * hM;
    var range = m ? lo.toFixed(1) + " - " + hi.toFixed(1) + " kg" : (lo / 0.45359237).toFixed(1) + " - " + (hi / 0.45359237).toFixed(1) + " lb";
    var goalBmi = Math.max(15, Math.min(35, parseFloat($("#bmiGoal") ? $("#bmiGoal").value : 22) || 22));
    var goalKg = goalBmi * hM * hM;
    var diffKg = kg - goalKg;
    var diffDisplay = m ? Math.abs(diffKg).toFixed(1) + " kg" : (Math.abs(diffKg) / 0.45359237).toFixed(1) + " lb";
    var goalText = Math.abs(diffKg) < 0.1 ? "At Goal Weight" : (diffKg > 0 ? "Lose " + diffDisplay : "Gain " + diffDisplay);

    var bmiPrime = bmi / (isAsia ? 23 : 25);
    var ponderal = kg / (hM * hM * hM);
    var pos = Math.max(0, Math.min(100, (bmi - 15) / (40 - 15) * 100));

    out.innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<span class="big" style="margin:0;">' + bmi.toFixed(1) + '</span>' +
        '<span class="badge ' + cls + '">' + cat + '</span>' +
      '</div>' +
      '<div class="scale" role="img" aria-label="BMI scale from 15 to 40"><span class="mark" style="left:' + pos + '%"></span></div>' +
      '<div class="scale-labels"><span>15 (Low)</span><span>18.5</span><span>' + (isAsia ? '23.0' : '25.0') + '</span><span>' + (isAsia ? '25.0+' : '30.0+') + '</span><span>40</span></div>' +
      '<dl class="stats" style="margin-top:12px;">' +
        '<div><dt>Healthy Range</dt><dd style="font-size:15px;">' + range + '</dd></div>' +
        '<div><dt>Goal (BMI ' + goalBmi.toFixed(1) + ')</dt><dd style="font-size:15px;">' + goalText + '</dd></div>' +
        '<div><dt>BMI Prime</dt><dd style="font-size:15px;">' + bmiPrime.toFixed(2) + '</dd></div>' +
        '<div><dt>Ponderal Index</dt><dd style="font-size:15px;">' + ponderal.toFixed(1) + ' kg/m³</dd></div>' +
      '</dl>';
  }
  TK.$$("input, select").forEach(function (i) {
    var evt = (i.type === "radio" || i.tagName === "SELECT") ? "change" : "input";
    i.addEventListener(evt, i.type === "radio" ? sync : calc);
  });
  sync();
})();
