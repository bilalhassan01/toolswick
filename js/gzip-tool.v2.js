/**
 * GZIP Compressor & Extractor + Text/Base64 Payload Tester (Toolswick Ticketing Desk Edition)
 * Zero-upload client-side CompressionStream / DecompressionStream with file receipts, SHA-256 verification, text preview, and live payload testing.
 */
(function () {
  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  async function sha256Short(blob) {
    try {
      if (!crypto || !crypto.subtle) return 'n/a';
      const buf = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .slice(0, 6)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return 'n/a';
    }
  }

  function uint8ToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToUint8(b64) {
    const clean = b64.replace(/\s+/g, '');
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function wireDrop(dropEl, inputEl, onFile) {
    if (!dropEl || !inputEl) return;
    dropEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropEl.classList.add('drag');
    });
    dropEl.addEventListener('dragleave', () => dropEl.classList.remove('drag'));
    dropEl.addEventListener('drop', (e) => {
      e.preventDefault();
      dropEl.classList.remove('drag');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
    });
    inputEl.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) onFile(e.target.files[0]);
    });
  }

  function init() {
    const modeTabs = document.querySelectorAll('.gzip-mode-tab');
    const sections = {
      compress: document.getElementById('gzipCompressSection'),
      decompress: document.getElementById('gzipDecompressSection'),
      text: document.getElementById('gzipTextSection'),
    };
    if (!sections.compress) return;

    modeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const m = tab.dataset.mode;
        modeTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('on', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        Object.keys(sections).forEach((k) => {
          if (sections[k]) sections[k].style.display = k === m ? 'block' : 'none';
        });
      });
    });

    // TAB 1: COMPRESS FILE
    const compDrop = document.getElementById('gzipCompDrop');
    const compFileIn = document.getElementById('gzipCompFile');
    const compReceipt = document.getElementById('gzipCompReceipt');
    const compFileInfo = document.getElementById('gzipCompFileInfo');
    const compClearBtn = document.getElementById('gzipCompClearBtn');
    const compBtn = document.getElementById('gzipCompBtn');
    const compResults = document.getElementById('gzipCompResults');
    const compStats = document.getElementById('gzipCompStats');
    const compDownBtn = document.getElementById('gzipCompDownloadBtn');

    let compFile = null;
    let compBlob = null;

    function clearComp() {
      compFile = null;
      compBlob = null;
      if (compFileIn) compFileIn.value = '';
      if (compReceipt) compReceipt.style.display = 'none';
      if (compResults) compResults.style.display = 'none';
      if (compBtn) compBtn.disabled = true;
    }

    wireDrop(compDrop, compFileIn, (file) => {
      compFile = file;
      compBlob = null;
      if (compFileInfo) compFileInfo.textContent = `${file.name} (${formatBytes(file.size)})`;
      if (compReceipt) compReceipt.style.display = 'block';
      if (compBtn) compBtn.disabled = false;
      if (compResults) compResults.style.display = 'none';
      if (window.TK && TK.toast) TK.toast(`Loaded ${file.name}`, 'info');
    });

    if (compClearBtn) compClearBtn.addEventListener('click', clearComp);

    if (compBtn) {
      compBtn.addEventListener('click', async () => {
        if (!compFile) return;
        if (typeof CompressionStream === 'undefined') {
          if (window.TK && TK.toast) TK.toast('CompressionStream API is not supported in this browser.', 'error');
          return;
        }
        compBtn.disabled = true;
        compBtn.textContent = 'Compressing…';
        try {
          const stream = compFile.stream().pipeThrough(new CompressionStream('gzip'));
          compBlob = await new Response(stream).blob();
          const orig = compFile.size;
          const gz = compBlob.size;
          const savedPct = orig > 0 ? (((orig - gz) / orig) * 100).toFixed(1) : '0.0';
          const hash = await sha256Short(compBlob);

          if (compStats) {
            compStats.innerHTML = `
              <div><dt>Original Size</dt><dd>${formatBytes(orig)}</dd></div>
              <div><dt>Compressed (.gz)</dt><dd style="color:var(--pri);">${formatBytes(gz)}</dd></div>
              <div><dt>Space Saved</dt><dd style="color:${parseFloat(savedPct) >= 0 ? 'var(--ok)' : 'var(--warn)'};">${savedPct}%</dd></div>
              <div><dt>SHA-256 (prefix)</dt><dd style="font-family:var(--mono);font-size:14px;">${hash}</dd></div>`;
          }
          if (compResults) compResults.style.display = 'block';
          if (window.TK && TK.toast) TK.toast(`Compressed to ${formatBytes(gz)}`, 'success');
        } catch (err) {
          console.error(err);
          if (window.TK && TK.toast) TK.toast('Compression failed.', 'error');
        } finally {
          compBtn.disabled = false;
          compBtn.textContent = 'Compress to .gz';
        }
      });
    }

    if (compDownBtn) {
      compDownBtn.addEventListener('click', () => {
        if (!compBlob || !compFile) return;
        const url = URL.createObjectURL(compBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${compFile.name}.gz`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }

    // TAB 2: DECOMPRESS FILE
    const decompDrop = document.getElementById('gzipDecompDrop');
    const decompFileIn = document.getElementById('gzipDecompFile');
    const decompReceipt = document.getElementById('gzipDecompReceipt');
    const decompFileInfo = document.getElementById('gzipDecompFileInfo');
    const decompClearBtn = document.getElementById('gzipDecompClearBtn');
    const decompBtn = document.getElementById('gzipDecompBtn');
    const decompResults = document.getElementById('gzipDecompResults');
    const decompStats = document.getElementById('gzipDecompStats');
    const decompPrevWrap = document.getElementById('gzipDecompPreviewWrap');
    const decompPrev = document.getElementById('gzipDecompPreview');
    const copyExtractedBtn = document.getElementById('gzipCopyExtractedBtn');
    const decompDownBtn = document.getElementById('gzipDecompDownloadBtn');

    let decompFile = null;
    let decompBlob = null;

    function clearDecomp() {
      decompFile = null;
      decompBlob = null;
      if (decompFileIn) decompFileIn.value = '';
      if (decompReceipt) decompReceipt.style.display = 'none';
      if (decompResults) decompResults.style.display = 'none';
      if (decompPrevWrap) decompPrevWrap.style.display = 'none';
      if (decompBtn) decompBtn.disabled = true;
    }

    wireDrop(decompDrop, decompFileIn, (file) => {
      decompFile = file;
      decompBlob = null;
      if (decompFileInfo) decompFileInfo.textContent = `${file.name} (${formatBytes(file.size)})`;
      if (decompReceipt) decompReceipt.style.display = 'block';
      if (decompBtn) decompBtn.disabled = false;
      if (decompResults) decompResults.style.display = 'none';
      if (window.TK && TK.toast) TK.toast(`Loaded ${file.name}`, 'info');
    });

    if (decompClearBtn) decompClearBtn.addEventListener('click', clearDecomp);

    if (decompBtn) {
      decompBtn.addEventListener('click', async () => {
        if (!decompFile) return;
        if (typeof DecompressionStream === 'undefined') {
          if (window.TK && TK.toast) TK.toast('DecompressionStream API is not supported in this browser.', 'error');
          return;
        }
        decompBtn.disabled = true;
        decompBtn.textContent = 'Extracting…';
        try {
          const stream = decompFile.stream().pipeThrough(new DecompressionStream('gzip'));
          decompBlob = await new Response(stream).blob();
          const compSize = decompFile.size;
          const extSize = decompBlob.size;
          const ratio = compSize > 0 ? `${(extSize / compSize).toFixed(2)}×` : '1×';
          const hash = await sha256Short(decompBlob);

          if (decompStats) {
            decompStats.innerHTML = `
              <div><dt>Archive Size</dt><dd>${formatBytes(compSize)}</dd></div>
              <div><dt>Extracted Size</dt><dd style="color:var(--ok);">${formatBytes(extSize)}</dd></div>
              <div><dt>Expansion</dt><dd>${ratio}</dd></div>
              <div><dt>SHA-256 (prefix)</dt><dd style="font-family:var(--mono);font-size:14px;">${hash}</dd></div>`;
          }

          if (decompPrevWrap && decompPrev) {
            const sampleBuf = await decompBlob.slice(0, 65536).arrayBuffer();
            const sampleBytes = new Uint8Array(sampleBuf);
            let nonPrint = 0;
            for (let i = 0; i < Math.min(sampleBytes.length, 512); i++) {
              const b = sampleBytes[i];
              if (b === 0 || (b < 9 && b !== 7) || (b > 13 && b < 32)) nonPrint++;
            }
            if (nonPrint < 4) {
              decompPrev.value = new TextDecoder('utf-8', { fatal: false }).decode(sampleBytes);
              decompPrevWrap.style.display = 'block';
            } else {
              decompPrev.value = '';
              decompPrevWrap.style.display = 'none';
            }
          }

          if (decompResults) decompResults.style.display = 'block';
          if (window.TK && TK.toast) TK.toast('GZIP archive extracted successfully!', 'success');
        } catch (err) {
          console.error(err);
          if (window.TK && TK.toast) TK.toast('Extraction failed: File may not be a valid GZIP archive.', 'error');
        } finally {
          decompBtn.disabled = false;
          decompBtn.textContent = 'Extract GZIP Archive';
        }
      });
    }

    if (copyExtractedBtn && decompPrev) {
      copyExtractedBtn.addEventListener('click', () => {
        if (window.TK && TK.copyText) TK.copyText(decompPrev.value, 'Extracted Text');
      });
    }

    if (decompDownBtn) {
      decompDownBtn.addEventListener('click', () => {
        if (!decompBlob || !decompFile) return;
        let outName = decompFile.name.replace(/\.gz$/i, '');
        if (outName === decompFile.name) outName += '.extracted';
        const url = URL.createObjectURL(decompBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }

    // TAB 3: LIVE TEXT <-> BASE64 GZIP
    const plainIn = document.getElementById('gzipPlainIn');
    const b64Out = document.getElementById('gzipB64Out');
    const txtCompBtn = document.getElementById('gzipTextCompressBtn');
    const txtDecompBtn = document.getElementById('gzipTextDecompressBtn');
    const txtSampleBtn = document.getElementById('gzipTextSampleBtn');
    const copyB64Btn = document.getElementById('gzipCopyB64Btn');
    const rawStat = document.getElementById('gzipTxtRawBytes');
    const gzStat = document.getElementById('gzipTxtGzBytes');
    const ratioStat = document.getElementById('gzipTxtRatio');

    async function compressText() {
      if (!plainIn || !b64Out) return;
      const text = plainIn.value || '';
      const rawBytes = new TextEncoder().encode(text);
      if (rawStat) rawStat.textContent = formatBytes(rawBytes.length);
      if (!text.length) {
        b64Out.value = '';
        if (gzStat) gzStat.textContent = '0 B';
        if (ratioStat) ratioStat.textContent = '0%';
        return;
      }
      if (typeof CompressionStream === 'undefined') return;
      try {
        const blob = new Blob([rawBytes]);
        const compressed = await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
        const gzBytes = new Uint8Array(compressed);
        b64Out.value = uint8ToBase64(gzBytes);
        if (gzStat) gzStat.textContent = formatBytes(gzBytes.length);
        const pct = rawBytes.length > 0 ? (((rawBytes.length - gzBytes.length) / rawBytes.length) * 100).toFixed(1) : '0.0';
        if (ratioStat) ratioStat.textContent = `${pct}%`;
      } catch (err) {
        console.error(err);
      }
    }

    async function decompressBase64() {
      if (!plainIn || !b64Out) return;
      if (typeof DecompressionStream === 'undefined') return;
      try {
        const bytes = base64ToUint8(b64Out.value);
        const blob = new Blob([bytes]);
        const decomp = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        const outBytes = new Uint8Array(decomp);
        plainIn.value = new TextDecoder('utf-8', { fatal: false }).decode(outBytes);
        if (rawStat) rawStat.textContent = formatBytes(outBytes.length);
        if (gzStat) gzStat.textContent = formatBytes(bytes.length);
        const pct = outBytes.length > 0 ? (((outBytes.length - bytes.length) / outBytes.length) * 100).toFixed(1) : '0.0';
        if (ratioStat) ratioStat.textContent = `${pct}%`;
        if (window.TK && TK.toast) TK.toast('Decoded Base64 GZIP payload!', 'success');
      } catch (err) {
        console.error(err);
        if (window.TK && TK.toast) TK.toast('Invalid Base64 GZIP string', 'error');
      }
    }

    if (txtCompBtn) txtCompBtn.addEventListener('click', compressText);
    if (txtDecompBtn) txtDecompBtn.addEventListener('click', decompressBase64);
    if (plainIn) plainIn.addEventListener('input', compressText);
    if (copyB64Btn && b64Out) {
      copyB64Btn.addEventListener('click', () => {
        if (window.TK && TK.copyText) TK.copyText(b64Out.value, 'GZIP Base64');
      });
    }
    if (txtSampleBtn && plainIn) {
      txtSampleBtn.addEventListener('click', () => {
        plainIn.value = JSON.stringify(
          {
            tool: 'Toolswick GZIP',
            features: ['Streaming compression', 'Zero server upload', 'Base64 GZIP tester', 'SHA-256 verification'],
            repeatPayload: 'GZIP compresses repeated keys and strings very effectively. '.repeat(4),
          },
          null,
          2
        );
        compressText();
      });
    }

    compressText();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
