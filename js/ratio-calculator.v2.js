// ratio-calculator.v2.js - Ratio, Proportion, Visual Aspect Scaler & Ratio Splitter
(function () {
  "use strict";

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    if (!a || !b) return 1;
    while (b) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function fmt(n, dp) {
    if (!Number.isFinite(n)) return "--";
    return n.toLocaleString("en-US", { maximumFractionDigits: dp == null ? 4 : dp });
  }

  function init() {
    var tabs = [
      [document.getElementById("ratioTabSolve"), document.getElementById("ratioPanelSolve")],
      [document.getElementById("ratioTabAspect"), document.getElementById("ratioPanelAspect")],
      [document.getElementById("ratioTabSimplify"), document.getElementById("ratioPanelSimplify")],
      [document.getElementById("ratioTabSplit"), document.getElementById("ratioPanelSplit")]
    ];

    var activeModeIdx = 0;

    tabs.forEach(function (pair, idx) {
      if (!pair[0]) return;
      pair[0].addEventListener("click", function () {
        activeModeIdx = idx;
        tabs.forEach(function (p, j) {
          if (p[0]) p[0].classList.toggle("on", j === idx);
          if (p[1]) p[1].style.display = j === idx ? "block" : "none";
        });
      });
    });

    // 1. Proportion Solver A:B = C:D
    var inA = document.getElementById("ratioA");
    var inB = document.getElementById("ratioB");
    var inC = document.getElementById("ratioC");
    var inD = document.getElementById("ratioD");
    var resSolve = document.getElementById("ratioResSolve");
    var formulaNote = document.getElementById("ratioFormulaNote");
    var kpiSimp = document.getElementById("ratioKpiSimp");
    var kpiMult = document.getElementById("ratioKpiMult");
    var kpiDec = document.getElementById("ratioKpiDec");

    function solveProportion() {
      if (!inA || !inB || !inC || !inD) return;
      var a = inA.value === "" ? null : parseFloat(inA.value);
      var b = inB.value === "" ? null : parseFloat(inB.value);
      var c = inC.value === "" ? null : parseFloat(inC.value);
      var d = inD.value === "" ? null : parseFloat(inD.value);
      var nulls = [a, b, c, d].filter(function (v) { return v === null; }).length;

      if (nulls !== 1) {
        if (resSolve) resSolve.textContent = "Leave exactly 1 box blank to solve";
        if (formulaNote) formulaNote.textContent = "Fill any 3 numbers and keep the unknown field empty.";
        return;
      }

      var res = NaN;
      var solvedVar = "";
      var formula = "";
      var resolved = { a: a, b: b, c: c, d: d };

      if (a === null && d !== 0) {
        res = (b * c) / d; solvedVar = "A"; resolved.a = res;
        formula = "A = (" + b + " * " + c + ") / " + d + " = " + fmt(res);
      } else if (b === null && c !== 0) {
        res = (a * d) / c; solvedVar = "B"; resolved.b = res;
        formula = "B = (" + a + " * " + d + ") / " + c + " = " + fmt(res);
      } else if (c === null && b !== 0) {
        res = (a * d) / b; solvedVar = "C"; resolved.c = res;
        formula = "C = (" + a + " * " + d + ") / " + b + " = " + fmt(res);
      } else if (d === null && a !== 0) {
        res = (b * c) / a; solvedVar = "D"; resolved.d = res;
        formula = "D = (" + b + " * " + c + ") / " + a + " = " + fmt(res);
      }

      if (!Number.isFinite(res)) {
        if (resSolve) resSolve.textContent = "Cannot divide by zero";
        return;
      }

      if (resSolve) resSolve.textContent = solvedVar + " = " + fmt(res, 4);
      if (formulaNote) formulaNote.textContent = fmt(resolved.a) + " : " + fmt(resolved.b) + " = " + fmt(resolved.c) + " : " + fmt(resolved.d) + "  |  " + formula;

      var g = gcd(resolved.a, resolved.b);
      if (kpiSimp) kpiSimp.textContent = Math.round(resolved.a / g) + ":" + Math.round(resolved.b / g);
      if (kpiMult && resolved.a) kpiMult.textContent = fmt(resolved.c / resolved.a, 3) + "x";
      if (kpiDec && resolved.b) kpiDec.textContent = fmt(resolved.a / resolved.b, 3);
    }

    [inA, inB, inC, inD].forEach(function (el) {
      if (el) el.addEventListener("input", solveProportion);
    });

    document.querySelectorAll("[data-rpreset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-rpreset").split(",");
        if (inA) inA.value = parts[0];
        if (inB) inB.value = parts[1];
        if (inC) inC.value = parts[2];
        if (inD) inD.value = "";
        solveProportion();
      });
    });

    var swapAB = document.getElementById("ratioSwapABBtn");
    if (swapAB) {
      swapAB.addEventListener("click", function () {
        var va = inA.value; inA.value = inB.value; inB.value = va;
        var vc = inC.value; inC.value = inD.value; inD.value = vc;
        solveProportion();
      });
    }

    var resetSolve = document.getElementById("ratioResetSolveBtn");
    if (resetSolve) {
      resetSolve.addEventListener("click", function () {
        if (inD) inD.value = "";
        solveProportion();
      });
    }

    // 2. Aspect Ratio & Visual Scaler
    var arW1 = document.getElementById("ratioArW1");
    var arH1 = document.getElementById("ratioArH1");
    var arW2 = document.getElementById("ratioArW2");
    var arH2 = document.getElementById("ratioArH2");
    var roundChk = document.getElementById("ratioRoundInt");
    var resAspectDesc = document.getElementById("ratioResAspectDesc");
    var orientBadge = document.getElementById("ratioOrientBadge");
    var previewBox = document.getElementById("ratioPreviewBox");
    var previewLabel = document.getElementById("ratioPreviewLabel");
    var previewDims = document.getElementById("ratioPreviewDims");
    var scaleBody = document.getElementById("ratioScaleBody");
    var aspectPresets = document.querySelectorAll(".ratio-preset-btn");

    function roundVal(n) {
      return roundChk && roundChk.checked ? Math.round(n) : Math.round(n * 100) / 100;
    }

    function updateAspectUI(changedSide) {
      if (!arW1 || !arH1 || !arW2 || !arH2) return;
      var w1 = parseFloat(arW1.value) || 0;
      var h1 = parseFloat(arH1.value) || 0;
      if (w1 <= 0 || h1 <= 0) return;

      if (changedSide === "h2") {
        var h2In = parseFloat(arH2.value) || 0;
        if (h2In > 0) arW2.value = roundVal((h2In * w1) / h1);
      } else {
        var w2In = parseFloat(arW2.value) || 0;
        if (w2In > 0) arH2.value = roundVal((w2In * h1) / w1);
      }

      var div = gcd(w1, h1);
      var sw = Math.round(w1) / div;
      var sh = Math.round(h1) / div;
      var dec = (w1 / h1).toFixed(3);
      var rw2 = parseFloat(arW2.value) || w1;
      var rh2 = parseFloat(arH2.value) || h1;

      if (resAspectDesc) resAspectDesc.textContent = "Ratio " + sw + ":" + sh + " (" + dec + ":1)";
      if (orientBadge) {
        if (Math.abs(w1 - h1) < 0.01) {
          orientBadge.textContent = "Square"; orientBadge.className = "pill warn";
        } else if (w1 > h1) {
          orientBadge.textContent = "Landscape"; orientBadge.className = "pill ok";
        } else {
          orientBadge.textContent = "Portrait"; orientBadge.className = "pill";
        }
      }

      if (previewBox) {
        var maxW = 240, maxH = 140;
        var ratio = w1 / h1;
        var bw = maxW, bh = maxW / ratio;
        if (bh > maxH) { bh = maxH; bw = maxH * ratio; }
        previewBox.style.width = Math.max(44, Math.round(bw)) + "px";
        previewBox.style.height = Math.max(44, Math.round(bh)) + "px";
        if (previewLabel) previewLabel.textContent = sw + ":" + sh;
        if (previewDims) previewDims.textContent = fmt(rw2, 0) + " x " + fmt(rh2, 0);
      }

      if (scaleBody) {
        var factors = [0.5, 0.75, 1, 1.5, 2, 3];
        scaleBody.innerHTML = factors.map(function (f) {
          var fw = Math.round(rw2 * f);
          var fh = Math.round(rh2 * f);
          var mp = ((fw * fh) / 1000000).toFixed(2);
          return '<tr style="border-bottom:1px solid var(--line);">' +
            '<td class="mono" style="padding:5px 4px;">' + f + '&times;</td>' +
            '<td class="mono" style="padding:5px 4px;font-weight:600;">' + fw + ' &times; ' + fh + ' px</td>' +
            '<td class="mono" style="padding:5px 4px;text-align:right;color:var(--mut);">' + mp + ' MP</td>' +
          '</tr>';
        }).join("");
      }
    }

    if (arW1) arW1.addEventListener("input", function () { updateAspectUI("w2"); });
    if (arH1) arH1.addEventListener("input", function () { updateAspectUI("w2"); });
    if (arW2) arW2.addEventListener("input", function () { updateAspectUI("w2"); });
    if (arH2) arH2.addEventListener("input", function () { updateAspectUI("h2"); });
    if (roundChk) roundChk.addEventListener("change", function () { updateAspectUI("w2"); });

    aspectPresets.forEach(function (btn) {
      btn.addEventListener("click", function () {
        aspectPresets.forEach(function (b) { b.classList.toggle("on", b === btn); });
        if (arW1) arW1.value = btn.getAttribute("data-w");
        if (arH1) arH1.value = btn.getAttribute("data-h");
        if (arW2) arW2.value = btn.getAttribute("data-w");
        updateAspectUI("w2");
      });
    });

    var flipBtn = document.getElementById("ratioFlipAspectBtn");
    if (flipBtn) {
      flipBtn.addEventListener("click", function () {
        var t = arW1.value; arW1.value = arH1.value; arH1.value = t;
        var t2 = arW2.value; arW2.value = arH2.value; arH2.value = t2;
        updateAspectUI("w2");
      });
    }

    var copyCssBtn = document.getElementById("ratioCopyCssBtn");
    if (copyCssBtn) {
      copyCssBtn.addEventListener("click", function () {
        var w1 = parseFloat(arW1.value) || 16;
        var h1 = parseFloat(arH1.value) || 9;
        var g = gcd(w1, h1);
        var rule = "aspect-ratio: " + Math.round(w1 / g) + " / " + Math.round(h1 / g) + "; /* " + arW2.value + "x" + arH2.value + " */";
        if (window.TK && TK.copyText) TK.copyText(rule, "CSS aspect-ratio");
      });
    }

    // 3. Simplify & Compare Ratios
    var simA = document.getElementById("ratioSimA");
    var simB = document.getElementById("ratioSimB");
    var resSimResult = document.getElementById("ratioResSimResult");
    var resSimDec = document.getElementById("ratioResSimDec");
    var cmpC = document.getElementById("ratioCmpC");
    var cmpD = document.getElementById("ratioCmpD");
    var cmpTitle = document.getElementById("ratioCompareTitle");
    var cmpSub = document.getElementById("ratioCompareSub");

    function simplifyAndCompare() {
      var a = parseFloat(simA ? simA.value : 0) || 0;
      var b = parseFloat(simB ? simB.value : 0) || 0;
      if (a <= 0 || b <= 0) {
        if (resSimResult) resSimResult.textContent = "--";
        if (resSimDec) resSimDec.textContent = "Enter positive values";
        return;
      }
      var g = gcd(a, b);
      var sa = Math.round(a) / g;
      var sb = Math.round(b) / g;
      if (resSimResult) resSimResult.textContent = sa + " : " + sb;
      if (resSimDec) resSimDec.textContent = "GCD = " + g + " · Decimal = " + (a / b).toFixed(4) + " : 1";

      var c = parseFloat(cmpC ? cmpC.value : 0) || 0;
      var d = parseFloat(cmpD ? cmpD.value : 0) || 0;
      if (c > 0 && d > 0 && cmpTitle && cmpSub) {
        var r1 = a / b, r2 = c / d;
        var diffPct = Math.abs(((r1 - r2) / r2) * 100);
        if (Math.abs(r1 - r2) < 0.0001) {
          cmpTitle.textContent = "Exact Match (Equivalent Ratios)";
          cmpTitle.style.color = "var(--ok)";
        } else if (r1 > r2) {
          cmpTitle.textContent = "A:B is wider / larger by " + diffPct.toFixed(1) + "%";
          cmpTitle.style.color = "var(--pri)";
        } else {
          cmpTitle.textContent = "C:D is wider / larger by " + diffPct.toFixed(1) + "%";
          cmpTitle.style.color = "var(--warn)";
        }
        var g2 = gcd(c, d);
        cmpSub.textContent = sa + ":" + sb + " (" + r1.toFixed(3) + ") vs " + (Math.round(c) / g2) + ":" + (Math.round(d) / g2) + " (" + r2.toFixed(3) + ")";
      }
    }

    [simA, simB, cmpC, cmpD].forEach(function (el) {
      if (el) el.addEventListener("input", simplifyAndCompare);
    });

    // 4. Split Total by Ratio
    var splitTot = document.getElementById("ratioSplitTotal");
    var splitParts = document.getElementById("ratioSplitParts");
    var splitRes = document.getElementById("ratioSplitRes");

    function updateSplit() {
      if (!splitTot || !splitParts || !splitRes) return;
      var total = parseFloat(splitTot.value) || 0;
      var parts = splitParts.value.split(/[:,\s]+/).map(parseFloat).filter(function (n) { return Number.isFinite(n) && n > 0; });
      if (!parts.length) {
        splitRes.innerHTML = '<div class="hint">Enter positive numbers separated by colons, like 3:2:1</div>';
        return;
      }
      var sum = parts.reduce(function (acc, n) { return acc + n; }, 0);
      splitRes.innerHTML = parts.map(function (p, i) {
        var share = (total * p) / sum;
        var pct = (p / sum) * 100;
        return (
          '<div class="tk-list-item">' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">' +
                '<span>Part ' + (i + 1) + ' (<strong class="mono">' + p + '</strong> / ' + fmt(sum, 2) + ')</span>' +
                '<strong class="mono" style="color:var(--pri);">' + fmt(share, 2) + ' (' + pct.toFixed(1) + '%)</strong>' +
              '</div>' +
              '<div class="tk-split-bar"><div style="width:' + pct.toFixed(1) + '%;background:var(--pri);"></div></div>' +
            '</div>' +
          '</div>'
        );
      }).join("");
    }

    if (splitTot) splitTot.addEventListener("input", updateSplit);
    if (splitParts) splitParts.addEventListener("input", updateSplit);
    document.querySelectorAll("[data-split]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (splitParts) splitParts.value = btn.getAttribute("data-split");
        updateSplit();
      });
    });

    var copyOut = document.getElementById("ratioCopyBtn");
    if (copyOut) {
      copyOut.addEventListener("click", function () {
        var txt = "";
        if (activeModeIdx === 0 && resSolve) txt = resSolve.textContent + " | " + (formulaNote ? formulaNote.textContent : "");
        else if (activeModeIdx === 1 && resAspectDesc) txt = resAspectDesc.textContent + " -> " + arW2.value + "x" + arH2.value;
        else if (activeModeIdx === 2 && resSimResult) txt = resSimResult.textContent + " (" + (resSimDec ? resSimDec.textContent : "") + ")";
        else if (activeModeIdx === 3 && splitRes) txt = splitRes.innerText;
        if (window.TK && TK.copyText) TK.copyText(txt, "Ratio result");
      });
    }

    solveProportion();
    updateAspectUI("w2");
    simplifyAndCompare();
    updateSplit();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
