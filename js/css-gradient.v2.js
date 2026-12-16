/**
 * CSS Gradient Generator (Toolswick Ticketing Desk Edition)
 * Supports Linear, Radial & Conic gradients, dynamic multi-stop colors, repeating toggle, curated swatches, Text/Button preview modes, Tailwind export & PNG download.
 */
(function () {
  const PRESETS = [
    { name: 'Hyper Blue', stops: [{ color: '#2563eb', pos: 0 }, { color: '#7c3aed', pos: 100 }], angle: 135 },
    { name: 'Sunset', stops: [{ color: '#f97316', pos: 0 }, { color: '#ec4899', pos: 100 }], angle: 135 },
    { name: 'Emerald', stops: [{ color: '#10b981', pos: 0 }, { color: '#0ea5e9', pos: 100 }], angle: 120 },
    { name: 'Aurora', stops: [{ color: '#06b6d4', pos: 0 }, { color: '#3b82f6', pos: 50 }, { color: '#8b5cf6', pos: 100 }], angle: 135 },
    { name: 'Citrus', stops: [{ color: '#f59e0b', pos: 0 }, { color: '#84cc16', pos: 100 }], angle: 90 },
    { name: 'Rosewater', stops: [{ color: '#f43f5e', pos: 0 }, { color: '#fb7185', pos: 50 }, { color: '#fda4af', pos: 100 }], angle: 135 },
    { name: 'Midnight', stops: [{ color: '#0f172a', pos: 0 }, { color: '#1e3a8a', pos: 60 }, { color: '#3b82f6', pos: 100 }], angle: 160 },
    { name: 'Peach', stops: [{ color: '#ff7e5f', pos: 0 }, { color: '#feb47b', pos: 100 }], angle: 90 },
    { name: 'Neon Mint', stops: [{ color: '#00f5a0', pos: 0 }, { color: '#00d9f5', pos: 100 }], angle: 135 },
    { name: 'Royal Plum', stops: [{ color: '#6366f1', pos: 0 }, { color: '#a855f7', pos: 50 }, { color: '#ec4899', pos: 100 }], angle: 45 },
  ];

  function randomHex() {
    const n = Math.floor(Math.random() * 0xffffff);
    return '#' + n.toString(16).padStart(6, '0');
  }

  function init() {
    const typeBtns = document.querySelectorAll('[data-gtype]');
    const repeatChk = document.getElementById('gradRepeatCheck');
    const reverseBtn = document.getElementById('gradReverseBtn');
    const randomBtn = document.getElementById('gradRandomBtn');
    const angleGroup = document.getElementById('gradAngleGroup');
    const radialGroup = document.getElementById('gradRadialGroup');
    const radialShapeSel = document.getElementById('gradRadialShape');
    const angleIn = document.getElementById('gradAngle');
    const angleVal = document.getElementById('gradAngleVal');
    const compassChips = document.querySelectorAll('#gradCompassChips .chip');
    const stopsListEl = document.getElementById('gradStopsList');
    const addStopBtn = document.getElementById('gradAddStopBtn');
    const presetsGrid = document.getElementById('gradPresetsGrid');
    const previewEl = document.getElementById('gradPreview');
    const prevModeBtns = document.querySelectorAll('[data-prev]');
    const cssOut = document.getElementById('gradCssOut');
    const copyCssBtn = document.getElementById('gradCopy');
    const copyTwBtn = document.getElementById('gradCopyTw');
    const pngBtn = document.getElementById('gradPngBtn');
    if (!previewEl || !cssOut) return;

    let gradType = 'linear';
    let angle = 135;
    let repeating = false;
    let radialShape = 'circle at center';
    let previewMode = 'surface';
    let stops = [
      { color: '#3b82f6', pos: 0 },
      { color: '#9333ea', pos: 100 },
    ];

    function buildGradientString() {
      const sorted = [...stops].sort((a, b) => a.pos - b.pos);
      const stopStr = sorted.map((s) => `${s.color} ${s.pos}%`).join(', ');
      const rep = repeating ? 'repeating-' : '';
      if (gradType === 'radial') {
        return `${rep}radial-gradient(${radialShape}, ${stopStr})`;
      }
      if (gradType === 'conic') {
        return `${rep}conic-gradient(from ${angle}deg at 50% 50%, ${stopStr})`;
      }
      return `${rep}linear-gradient(${angle}deg, ${stopStr})`;
    }

    function updatePreviewAndOutput() {
      const grad = buildGradientString();
      cssOut.value = `background: ${grad};`;

      if (angleGroup) angleGroup.style.display = gradType === 'radial' ? 'none' : 'block';
      if (radialGroup) radialGroup.style.display = gradType === 'radial' ? 'block' : 'none';
      if (angleVal) angleVal.textContent = `${angle}°`;
      if (angleIn) angleIn.value = String(angle);

      compassChips.forEach((c) => {
        c.classList.toggle('on', parseInt(c.dataset.ang || '-1', 10) === angle);
      });

      if (previewMode === 'text') {
        previewEl.style.background = 'var(--surface-raised)';
        previewEl.innerHTML = `<div style="font-size:clamp(28px,4vw,42px);font-weight:900;letter-spacing:-0.03em;text-align:center;background:${grad};-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.15;">Toolswick Gradient Text Preview</div>`;
      } else if (previewMode === 'button') {
        previewEl.style.background = 'var(--surface-raised)';
        previewEl.innerHTML = `<button type="button" style="border:none;border-radius:10px;padding:14px 28px;font-size:16px;font-weight:700;color:#fff;background:${grad};box-shadow:0 10px 24px -8px rgba(0,0,0,0.35);cursor:pointer;">Call To Action Button</button>`;
      } else {
        previewEl.style.background = grad;
        previewEl.innerHTML = '';
      }
    }

    function renderStops() {
      if (!stopsListEl) return;
      stopsListEl.innerHTML = stops
        .map(
          (s, idx) => `
          <div class="tk-stop-row">
            <input type="color" class="grad-stop-col" data-idx="${idx}" value="${s.color}" aria-label="Stop ${idx + 1} color">
            <input type="text" class="field grad-stop-hex" data-idx="${idx}" value="${s.color.toUpperCase()}" maxlength="7" aria-label="Stop ${idx + 1} hex" style="font-family:var(--mono);font-size:12px;padding:5px 8px;">
            <input type="range" class="grad-stop-pos" data-idx="${idx}" min="0" max="100" value="${s.pos}" aria-label="Stop ${idx + 1} position">
            <span style="font-family:var(--mono);font-size:12px;color:var(--muted);min-width:36px;text-align:right;">${s.pos}%</span>
            <button type="button" class="btn ghost small grad-stop-del" data-idx="${idx}" ${stops.length <= 2 ? 'disabled' : ''} title="Remove stop" style="padding:3px 8px;min-height:26px;">×</button>
          </div>`
        )
        .join('');

      stopsListEl.querySelectorAll('.grad-stop-col').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = parseInt(inp.dataset.idx, 10);
          stops[i].color = inp.value;
          const hex = stopsListEl.querySelector(`.grad-stop-hex[data-idx="${i}"]`);
          if (hex) hex.value = inp.value.toUpperCase();
          updatePreviewAndOutput();
        });
      });

      stopsListEl.querySelectorAll('.grad-stop-hex').forEach((inp) => {
        inp.addEventListener('input', () => {
          const v = inp.value.trim();
          if (/^#[0-9a-fA-F]{6}$/.test(v)) {
            const i = parseInt(inp.dataset.idx, 10);
            stops[i].color = v;
            const col = stopsListEl.querySelector(`.grad-stop-col[data-idx="${i}"]`);
            if (col) col.value = v;
            updatePreviewAndOutput();
          }
        });
      });

      stopsListEl.querySelectorAll('.grad-stop-pos').forEach((inp) => {
        inp.addEventListener('input', () => {
          const i = parseInt(inp.dataset.idx, 10);
          stops[i].pos = parseInt(inp.value, 10) || 0;
          const row = inp.closest('.tk-stop-row');
          const lbl = row ? row.querySelector('span') : null;
          if (lbl) lbl.textContent = `${stops[i].pos}%`;
          updatePreviewAndOutput();
        });
      });

      stopsListEl.querySelectorAll('.grad-stop-del').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (stops.length <= 2) return;
          const i = parseInt(btn.dataset.idx, 10);
          stops.splice(i, 1);
          renderStops();
          updatePreviewAndOutput();
        });
      });

      if (addStopBtn) addStopBtn.disabled = stops.length >= 6;
    }

    function renderPresets() {
      if (!presetsGrid) return;
      presetsGrid.innerHTML = PRESETS.map((p, idx) => {
        const bg = `linear-gradient(${p.angle}deg, ${p.stops.map((s) => `${s.color} ${s.pos}%`).join(', ')})`;
        return `<button type="button" class="tk-grad-swatch" data-pidx="${idx}" title="${p.name}" aria-label="${p.name} preset" style="background:${bg};"></button>`;
      }).join('');

      presetsGrid.querySelectorAll('.tk-grad-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = PRESETS[parseInt(btn.dataset.pidx, 10)];
          if (!p) return;
          stops = p.stops.map((s) => ({ ...s }));
          angle = p.angle;
          gradType = 'linear';
          typeBtns.forEach((b) => {
            const on = b.dataset.gtype === 'linear';
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          renderStops();
          updatePreviewAndOutput();
        });
      });
    }

    typeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        gradType = btn.dataset.gtype || 'linear';
        typeBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        updatePreviewAndOutput();
      });
    });

    if (repeatChk) {
      repeatChk.addEventListener('change', () => {
        repeating = repeatChk.checked;
        updatePreviewAndOutput();
      });
    }

    if (radialShapeSel) {
      radialShapeSel.addEventListener('change', () => {
        radialShape = radialShapeSel.value;
        updatePreviewAndOutput();
      });
    }

    if (angleIn) {
      angleIn.addEventListener('input', () => {
        angle = parseInt(angleIn.value, 10) || 0;
        updatePreviewAndOutput();
      });
    }

    compassChips.forEach((c) => {
      c.addEventListener('click', () => {
        angle = parseInt(c.dataset.ang || '90', 10) || 0;
        updatePreviewAndOutput();
      });
    });

    if (addStopBtn) {
      addStopBtn.addEventListener('click', () => {
        if (stops.length >= 6) return;
        const pos = Math.round(stops.reduce((a, s) => a + s.pos, 0) / stops.length);
        stops.splice(stops.length - 1, 0, { color: randomHex(), pos: Math.min(95, Math.max(5, pos)) });
        renderStops();
        updatePreviewAndOutput();
      });
    }

    if (reverseBtn) {
      reverseBtn.addEventListener('click', () => {
        stops = stops
          .slice()
          .reverse()
          .map((s) => ({ color: s.color, pos: 100 - s.pos }));
        renderStops();
        updatePreviewAndOutput();
      });
    }

    if (randomBtn) {
      randomBtn.addEventListener('click', () => {
        angle = Math.floor(Math.random() * 8) * 45;
        stops = stops.map((s, idx) => ({
          color: randomHex(),
          pos: idx === 0 ? 0 : idx === stops.length - 1 ? 100 : Math.round((idx / (stops.length - 1)) * 100),
        }));
        renderStops();
        updatePreviewAndOutput();
      });
    }

    prevModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        previewMode = btn.dataset.prev || 'surface';
        prevModeBtns.forEach((b) => b.classList.toggle('on', b === btn));
        updatePreviewAndOutput();
      });
    });

    if (copyCssBtn) {
      copyCssBtn.addEventListener('click', () => {
        if (window.TK && TK.copyText) TK.copyText(cssOut.value, 'CSS Gradient');
      });
    }

    if (copyTwBtn) {
      copyTwBtn.addEventListener('click', () => {
        const grad = buildGradientString().replace(/,\s+/g, ',').replace(/\s+/g, '_');
        const tw = `bg-[${grad}]`;
        if (window.TK && TK.copyText) TK.copyText(tw, 'Tailwind Class');
      });
    }

    if (pngBtn) {
      pngBtn.addEventListener('click', () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 1200;
          canvas.height = 630;
          const ctx = canvas.getContext('2d');
          const sorted = [...stops].sort((a, b) => a.pos - b.pos);
          let grd;
          if (gradType === 'radial') {
            grd = ctx.createRadialGradient(600, 315, 20, 600, 315, 650);
          } else {
            const rad = ((angle - 90) * Math.PI) / 180;
            const len = 700;
            grd = ctx.createLinearGradient(
              600 - Math.cos(rad) * len,
              315 - Math.sin(rad) * len,
              600 + Math.cos(rad) * len,
              315 + Math.sin(rad) * len
            );
          }
          sorted.forEach((s) => grd.addColorStop(Math.max(0, Math.min(1, s.pos / 100)), s.color));
          ctx.fillStyle = grd;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const url = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = 'toolswick-gradient-1200x630.png';
          a.click();
          if (window.TK && TK.toast) TK.toast('Downloaded 1200x630 PNG!', 'success');
        } catch (err) {
          console.error(err);
          if (window.TK && TK.toast) TK.toast('Could not export PNG', 'error');
        }
      });
    }

    renderPresets();
    renderStops();
    updatePreviewAndOutput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
