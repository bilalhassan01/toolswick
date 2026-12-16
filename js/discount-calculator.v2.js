/**
 * Discount & Sale Price Calculator (Toolswick Ticketing Desk Edition)
 * Supports Sale Price + Quantity + Stackable Coupons, Reverse Discount %, and Two-Deal Comparison.
 */
(function () {
  function init() {
    const curSel = document.getElementById('discCur');
    const qtyIn = document.getElementById('discQty');
    const priceIn = document.getElementById('discPrice');
    const pctIn = document.getElementById('discPct');
    const pctRange = document.getElementById('discPctRange');
    const extraIn = document.getElementById('discExtraPct');
    const taxIn = document.getElementById('discTax');
    if (!priceIn) return;

    const finalEl = document.getElementById('discFinalPrice');
    const saveEl = document.getElementById('discSavings');
    const taxEl = document.getElementById('discTaxAmt');
    const effEl = document.getElementById('discEffPct');
    const subLine = document.getElementById('discSubLine');
    const pctBadge = document.getElementById('discPctBadge');
    const effBadge = document.getElementById('discEffBadge');
    const barPay = document.getElementById('discBarPay');
    const barSave = document.getElementById('discBarSave');
    const barTax = document.getElementById('discBarTax');
    const copyBtn = document.getElementById('discCopyBtn');
    const resetBtn = document.getElementById('discResetBtn');
    const presetBtns = document.querySelectorAll('.disc-preset-btn');

    const modeBtns = document.querySelectorAll('[data-disc-mode]');
    const panels = {
      sale: document.getElementById('discPanelSale'),
      reverse: document.getElementById('discPanelReverse'),
      compare: document.getElementById('discPanelCompare'),
    };

    function fmt(cur, n) {
      return `${cur} ${Number(n || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }

    function clampPct(v) {
      const n = parseFloat(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
    }

    function cur() {
      return (curSel && curSel.value) || '$';
    }

    function calculateSale() {
      const c = cur();
      const unitPrice = Math.max(0, parseFloat(priceIn.value) || 0);
      const qty = Math.max(1, parseInt(qtyIn && qtyIn.value ? qtyIn.value : '1', 10) || 1);
      const pct = clampPct(pctIn.value);
      const extra = clampPct(extraIn ? extraIn.value : 0);
      const taxPct = Math.max(0, parseFloat(taxIn ? taxIn.value : 0) || 0);

      if (pctRange) pctRange.value = String(Math.min(95, Math.round(pct)));
      if (pctBadge) pctBadge.textContent = `${pct % 1 === 0 ? pct : pct.toFixed(1)}% OFF`;

      presetBtns.forEach((b) => {
        b.classList.toggle('on', parseFloat(b.dataset.pct || '-1') === pct);
      });

      const origTotal = unitPrice * qty;
      const afterFirst = origTotal * (1 - pct / 100);
      const afterCoupon = afterFirst * (1 - extra / 100);
      const savedAmt = Math.max(0, origTotal - afterCoupon);
      const taxAmt = afterCoupon * (taxPct / 100);
      const finalAmt = afterCoupon + taxAmt;
      const effPct = origTotal > 0 ? (savedAmt / origTotal) * 100 : 0;

      if (finalEl) finalEl.textContent = fmt(c, finalAmt);
      if (saveEl) saveEl.textContent = fmt(c, savedAmt);
      if (taxEl) taxEl.textContent = fmt(c, taxAmt);
      if (effEl) effEl.textContent = `${effPct.toFixed(1)}%`;
      if (effBadge) effBadge.textContent = `${effPct.toFixed(1)}% saved`;
      if (subLine) {
        const perUnitStr = qty > 1 ? ` · ${fmt(c, finalAmt / qty)} each` : '';
        subLine.textContent = `Original: ${fmt(c, origTotal)} · ${qty} ${qty === 1 ? 'item' : 'items'}${perUnitStr}`;
      }

      const denom = afterCoupon + savedAmt + taxAmt;
      if (barPay && barSave && barTax && denom > 0) {
        barPay.style.width = `${((afterCoupon / denom) * 100).toFixed(2)}%`;
        barSave.style.width = `${((savedAmt / denom) * 100).toFixed(2)}%`;
        barTax.style.width = `${((taxAmt / denom) * 100).toFixed(2)}%`;
      } else if (barPay && barSave && barTax) {
        barPay.style.width = '100%';
        barSave.style.width = '0%';
        barTax.style.width = '0%';
      }

      return { c, unitPrice, qty, origTotal, pct, extra, effPct, taxPct, taxAmt, savedAmt, finalAmt };
    }

    // Mode 2: Reverse Find Discount %
    const revOrig = document.getElementById('discRevOrig');
    const revPaid = document.getElementById('discRevPaid');
    const revPctOut = document.getElementById('discRevPctOut');
    const revMeta = document.getElementById('discRevMeta');
    const revSaved = document.getElementById('discRevSaved');
    const revPayRatio = document.getElementById('discRevPayRatio');
    const revMarkup = document.getElementById('discRevMarkup');

    function calculateReverse() {
      if (!revOrig || !revPaid) return;
      const c = cur();
      const orig = Math.max(0, parseFloat(revOrig.value) || 0);
      const paid = Math.max(0, parseFloat(revPaid.value) || 0);
      const diff = orig - paid;
      const pctOff = orig > 0 ? (diff / orig) * 100 : 0;
      const payRatio = orig > 0 ? (paid / orig) * 100 : 0;
      const markup = paid > 0 && orig > paid ? ((orig - paid) / paid) * 100 : 0;

      if (revPctOut) {
        if (diff >= 0) {
          revPctOut.textContent = `${pctOff.toFixed(2)}% OFF`;
          revPctOut.className = 'tk-hero-digits is-ok';
        } else {
          revPctOut.textContent = `+${Math.abs(pctOff).toFixed(2)}%`;
          revPctOut.className = 'tk-hero-digits is-bad';
        }
      }
      if (revMeta) {
        revMeta.textContent =
          diff >= 0
            ? `You saved ${fmt(c, diff)} off the regular ${fmt(c, orig)} price.`
            : `Sale price is ${fmt(c, Math.abs(diff))} higher than the original price.`;
      }
      if (revSaved) revSaved.textContent = fmt(c, Math.max(0, diff));
      if (revPayRatio) revPayRatio.textContent = `${payRatio.toFixed(1)}%`;
      if (revMarkup) revMarkup.textContent = `+${markup.toFixed(1)}%`;
    }

    // Mode 3: Compare Two Deals
    const cmpIds = {
      pA: document.getElementById('discCmpPriceA'),
      d1A: document.getElementById('discCmpD1A'),
      d2A: document.getElementById('discCmpD2A'),
      pB: document.getElementById('discCmpPriceB'),
      d1B: document.getElementById('discCmpD1B'),
      d2B: document.getElementById('discCmpD2B'),
      fA: document.getElementById('discCmpFinalA'),
      eA: document.getElementById('discCmpEffA'),
      bA: document.getElementById('discCmpBadgeA'),
      fB: document.getElementById('discCmpFinalB'),
      eB: document.getElementById('discCmpEffB'),
      bB: document.getElementById('discCmpBadgeB'),
      verdict: document.getElementById('discCmpVerdict'),
    };

    function calculateCompare() {
      if (!cmpIds.pA || !cmpIds.pB) return;
      const c = cur();
      const pA = Math.max(0, parseFloat(cmpIds.pA.value) || 0);
      const d1A = clampPct(cmpIds.d1A.value);
      const d2A = clampPct(cmpIds.d2A.value);
      const finalA = pA * (1 - d1A / 100) * (1 - d2A / 100);
      const effA = pA > 0 ? ((pA - finalA) / pA) * 100 : 0;

      const pB = Math.max(0, parseFloat(cmpIds.pB.value) || 0);
      const d1B = clampPct(cmpIds.d1B.value);
      const d2B = clampPct(cmpIds.d2B.value);
      const finalB = pB * (1 - d1B / 100) * (1 - d2B / 100);
      const effB = pB > 0 ? ((pB - finalB) / pB) * 100 : 0;

      if (cmpIds.fA) cmpIds.fA.textContent = fmt(c, finalA);
      if (cmpIds.eA) cmpIds.eA.textContent = `${effA.toFixed(1)}%`;
      if (cmpIds.fB) cmpIds.fB.textContent = fmt(c, finalB);
      if (cmpIds.eB) cmpIds.eB.textContent = `${effB.toFixed(1)}%`;

      const diff = Math.abs(finalA - finalB);
      if (Math.abs(finalA - finalB) < 0.005) {
        if (cmpIds.bA) { cmpIds.bA.className = 'pill ok'; cmpIds.bA.textContent = 'Tie'; }
        if (cmpIds.bB) { cmpIds.bB.className = 'pill ok'; cmpIds.bB.textContent = 'Tie'; }
        if (cmpIds.verdict) cmpIds.verdict.innerHTML = 'Both deals cost the exact same amount.';
      } else if (finalA < finalB) {
        if (cmpIds.bA) { cmpIds.bA.className = 'pill ok'; cmpIds.bA.textContent = 'Winner'; }
        if (cmpIds.bB) { cmpIds.bB.className = 'pill'; cmpIds.bB.textContent = 'Higher Cost'; }
        if (cmpIds.verdict) {
          cmpIds.verdict.innerHTML = `<strong>Deal A wins</strong> — saves you <strong>${fmt(c, diff)}</strong> more than Deal B (${effA.toFixed(1)}% vs ${effB.toFixed(1)}% off).`;
        }
      } else {
        if (cmpIds.bB) { cmpIds.bB.className = 'pill ok'; cmpIds.bB.textContent = 'Winner'; }
        if (cmpIds.bA) { cmpIds.bA.className = 'pill'; cmpIds.bA.textContent = 'Higher Cost'; }
        if (cmpIds.verdict) {
          cmpIds.verdict.innerHTML = `<strong>Deal B wins</strong> — saves you <strong>${fmt(c, diff)}</strong> more than Deal A (${effB.toFixed(1)}% vs ${effA.toFixed(1)}% off).`;
        }
      }
    }

    function recalcAll() {
      calculateSale();
      calculateReverse();
      calculateCompare();
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.discMode;
        modeBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        Object.keys(panels).forEach((k) => {
          if (panels[k]) panels[k].style.display = k === mode ? '' : 'none';
        });
      });
    });

    [curSel, qtyIn, priceIn, pctIn, extraIn, taxIn].forEach((el) => {
      if (el) el.addEventListener('input', recalcAll);
      if (el) el.addEventListener('change', recalcAll);
    });

    if (pctRange) {
      pctRange.addEventListener('input', () => {
        pctIn.value = pctRange.value;
        calculateSale();
      });
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        pctIn.value = btn.dataset.pct || '20';
        calculateSale();
      });
    });

    [revOrig, revPaid].forEach((el) => {
      if (el) el.addEventListener('input', calculateReverse);
    });

    [cmpIds.pA, cmpIds.d1A, cmpIds.d2A, cmpIds.pB, cmpIds.d1B, cmpIds.d2B].forEach((el) => {
      if (el) el.addEventListener('input', calculateCompare);
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const d = calculateSale();
        const text = [
          `Original Total (${d.qty} x ${fmt(d.c, d.unitPrice)}): ${fmt(d.c, d.origTotal)}`,
          `Discount: ${d.pct}%${d.extra > 0 ? ` + ${d.extra}% extra coupon (Effective ${d.effPct.toFixed(1)}%)` : ''}`,
          `You Save: ${fmt(d.c, d.savedAmt)}`,
          `Sales Tax (${d.taxPct}%): ${fmt(d.c, d.taxAmt)}`,
          `Final Price: ${fmt(d.c, d.finalAmt)}`,
        ].join('\n');
        if (window.TK && TK.copyText) {
          TK.copyText(text, 'Breakdown');
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(text);
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (qtyIn) qtyIn.value = '1';
        priceIn.value = '100';
        pctIn.value = '20';
        if (extraIn) extraIn.value = '0';
        if (taxIn) taxIn.value = '0';
        if (revOrig) revOrig.value = '120';
        if (revPaid) revPaid.value = '84';
        if (cmpIds.pA) cmpIds.pA.value = '100';
        if (cmpIds.d1A) cmpIds.d1A.value = '25';
        if (cmpIds.d2A) cmpIds.d2A.value = '0';
        if (cmpIds.pB) cmpIds.pB.value = '100';
        if (cmpIds.d1B) cmpIds.d1B.value = '20';
        if (cmpIds.d2B) cmpIds.d2B.value = '10';
        recalcAll();
        if (window.TK && TK.toast) TK.toast('Reset discount calculator', 'info');
      });
    }

    recalcAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
