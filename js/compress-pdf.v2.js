// compress-pdf.v2.js — Client-Side Multi-PDF Compressor with Live Preview, Presets, Quality, DPI & Target KB
(function () {
  "use strict";

  var $ = TK.$;
  var $$ = TK.$$;
  var esc = TK.esc;
  var bytes = TK.bytes;

  var state = {
    mode: "balanced",
    q: 78,
    scale: 1.5,
    targetKb: null,
    stripMeta: true,
    grayscale: false,
    smartRaster: true,
    autoRun: true,
    items: [],
    nextId: 1,
    runId: 0
  };

  var debounceTimer = null;

  var MODE_PRESETS = {
    lossless: { q: 92, scale: 0, smartRaster: false, stripMeta: true, hint: "100% lossless object stream compaction & metadata cleanup. Preserves crisp vector text." },
    balanced: { q: 78, scale: 1.5, smartRaster: true, stripMeta: true, hint: "Compacts structure first, and smartly re-encodes scanned pages if lossless doesn't shrink." },
    strong:   { q: 56, scale: 1.0, smartRaster: true, stripMeta: true, hint: "Re-encodes every page at 110 DPI & 56% JPEG quality for maximum size reduction." },
    custom:   { hint: "Manual tuning: adjust Quality slider, DPI scale, Grayscale, or Target KB below." }
  };

  function initPdfWorker() {
    if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
    }
  }

  async function inspectPdf(file, item) {
    var buf = await file.arrayBuffer();
    item.buffer = buf;
    initPdfWorker();
    if (window.pdfjsLib) {
      try {
        var pdfDoc = await window.pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
        item.pages = pdfDoc.numPages;
        var page = await pdfDoc.getPage(1);
        var vp = page.getViewport({ scale: 0.3 });
        var cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.floor(vp.width));
        cv.height = Math.max(1, Math.floor(vp.height));
        await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
        item.thumbUrl = cv.toDataURL("image/png");
        return;
      } catch (e) {}
    }
    if (window.PDFLib && window.PDFLib.PDFDocument) {
      try {
        var doc = await window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
        item.pages = doc.getPageCount();
      } catch (e) {}
    }
  }

  async function losslessCompact(buffer, stripMeta) {
    var doc = await window.PDFLib.PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
    if (stripMeta) {
      doc.setTitle("");
      doc.setAuthor("");
      doc.setSubject("");
      doc.setKeywords([]);
      doc.setProducer("Toolswick");
      doc.setCreator("Toolswick");
    }
    return await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false
    });
  }

  async function rasterizePdf(buffer, scale, quality01, grayscale, stripMeta, runId) {
    initPdfWorker();
    if (!window.pdfjsLib || !window.PDFLib) throw new Error("PDF engines still loading.");
    var pdfDoc = await window.pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
    var outDoc = await window.PDFLib.PDFDocument.create();
    if (!stripMeta) {
      outDoc.setProducer("Toolswick PDF Compressor");
    }

    var safeScale = Math.max(0.45, Math.min(2.5, scale || 1.3));
    for (var p = 1; p <= pdfDoc.numPages; p++) {
      if (runId !== state.runId) return null;
      var page = await pdfDoc.getPage(p);
      var baseVp = page.getViewport({ scale: 1.0 });
      var vp = page.getViewport({ scale: safeScale });
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (grayscale) {
        ctx.filter = "grayscale(100%)";
      }
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      var dataUrl = canvas.toDataURL("image/jpeg", Math.max(0.12, Math.min(0.98, quality01)));
      var bin = atob(dataUrl.split(",")[1]);
      var jpgBytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) jpgBytes[i] = bin.charCodeAt(i);

      var embedded = await outDoc.embedJpg(jpgBytes);
      var newPage = outDoc.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(embedded, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
    return await outDoc.save({ useObjectStreams: true });
  }

  async function compressOne(item, runId) {
    if (!item.buffer) return;
    if (!window.PDFLib || !window.PDFLib.PDFDocument) {
      item.status = "error";
      item.err = "PDF library still loading — please retry.";
      return;
    }

    item.status = "working";
    item.err = null;
    item.targetMissed = false;
    render();

    var origSize = item.orig;
    var bestBytes = null;
    var methodLabel = "Lossless";

    try {
      // Step 1: Always attempt fast lossless structural compaction first
      var compactBytes = await losslessCompact(item.buffer, state.stripMeta);
      if (runId !== state.runId) return;
      bestBytes = compactBytes;

      var targetBytes = state.targetKb ? state.targetKb * 1024 : null;
      var needsRaster = false;

      if (targetBytes && bestBytes.byteLength > targetBytes) {
        needsRaster = true;
      } else if (state.mode === "strong") {
        needsRaster = true;
      } else if (state.scale > 0 && state.smartRaster && (compactBytes.byteLength >= origSize * 0.92 || state.grayscale)) {
        needsRaster = true;
      } else if (state.mode === "custom" && state.scale > 0) {
        needsRaster = true;
      }

      if (needsRaster && window.pdfjsLib) {
        var useScale = state.scale > 0 ? state.scale : 1.35;
        var useQ = state.q / 100;
        var rBytes = await rasterizePdf(item.buffer, useScale, useQ, state.grayscale, state.stripMeta, runId);
        if (runId !== state.runId || !rBytes) return;

        if (!targetBytes) {
          if (rBytes.byteLength < bestBytes.byteLength || state.grayscale || state.mode === "strong") {
            bestBytes = rBytes;
            methodLabel = Math.round(useScale * 100) + " DPI · Q" + state.q;
          }
        } else {
          // Iterative target-KB optimization
          bestBytes = rBytes.byteLength < bestBytes.byteLength ? rBytes : bestBytes;
          methodLabel = "Target " + state.targetKb + " KB";
          var attempts = [
            { s: useScale, q: 0.65 },
            { s: Math.min(useScale, 1.15), q: 0.50 },
            { s: Math.min(useScale, 0.95), q: 0.38 },
            { s: 0.78, q: 0.28 },
            { s: 0.62, q: 0.20 }
          ];
          for (var a = 0; a < attempts.length && bestBytes.byteLength > targetBytes; a++) {
            var tryBytes = await rasterizePdf(item.buffer, attempts[a].s, attempts[a].q, state.grayscale, state.stripMeta, runId);
            if (runId !== state.runId || !tryBytes) return;
            if (tryBytes.byteLength < bestBytes.byteLength) {
              bestBytes = tryBytes;
            }
          }
        }
      }

      // Never return a larger PDF than original unless grayscale/target explicitly forced smaller attempt
      if (bestBytes.byteLength >= origSize && !state.grayscale && !targetBytes) {
        bestBytes = new Uint8Array(item.buffer);
        methodLabel = "Already Optimal";
      }

      if (item.url) {
        try { URL.revokeObjectURL(item.url); } catch (e) {}
      }
      var blob = new Blob([bestBytes], { type: "application/pdf" });
      item.out = blob;
      item.outSize = blob.size;
      item.url = URL.createObjectURL(blob);
      item.outName = TK.baseName(item.name) + "-compressed.pdf";
      item.method = methodLabel;
      item.targetMissed = Boolean(targetBytes && blob.size > targetBytes);
      item.status = "done";
      TK.setStep(3);
    } catch (err) {
      item.status = "error";
      item.err = (err && err.message) ? err.message : "Could not compress PDF (file may be password-locked).";
    }
    render();
  }

  async function processAll() {
    if (!state.items.length) return;
    var run = ++state.runId;
    var statusEl = $("#compressPdfStatus");
    if (statusEl) statusEl.textContent = "Compressing " + state.items.length + " PDF(s) in browser memory...";

    for (var i = 0; i < state.items.length; i++) {
      if (run !== state.runId) return;
      await compressOne(state.items[i], run);
    }

    if (run === state.runId) {
      var done = state.items.filter(function (x) { return x.status === "done"; });
      if (statusEl) {
        statusEl.textContent = done.length + " of " + state.items.length + " PDF(s) compressed · 100% local";
      }
      if (done.length) {
        TK.toast("Compressed " + done.length + " PDF" + (done.length > 1 ? "s" : "") + " cleanly.", "success");
      }
    }
  }

  function schedule() {
    clearTimeout(debounceTimer);
    if (!state.autoRun || !state.items.length) {
      render();
      return;
    }
    debounceTimer = setTimeout(processAll, 240);
  }

  async function addFiles(fileList) {
    var added = 0;
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      if (!f || !/\.pdf$/i.test(f.name || "")) continue;
      var item = {
        id: state.nextId++,
        name: f.name,
        file: f,
        orig: f.size,
        pages: null,
        thumbUrl: null,
        buffer: null,
        out: null,
        outSize: null,
        url: null,
        status: "loaded",
        method: "",
        err: null,
        targetMissed: false
      };
      state.items.push(item);
      added++;
      await inspectPdf(f, item);
      render();
    }

    if (!added) {
      TK.toast("Please choose a valid .pdf file.", "error");
      return;
    }

    TK.setStep(2);
    if (state.autoRun) {
      processAll();
    }
  }

  function render() {
    var list = $("#compressPdfList");
    var kpis = $("#compressPdfKpis");
    var summary = $("#compressPdfSummary");
    var actionBtn = $("#compressPdfActionBtn");
    var zipBtn = $("#compressPdfZipBtn");

    var hasItems = state.items.length > 0;
    if (kpis) kpis.hidden = !hasItems;
    if (summary) summary.hidden = !hasItems;
    if (actionBtn) actionBtn.disabled = !hasItems;

    if (!hasItems) {
      if (list) list.innerHTML = "";
      TK.setStep(1);
      return;
    }

    var origSum = 0;
    var outSum = 0;
    var doneCount = 0;
    state.items.forEach(function (it) {
      origSum += it.orig || 0;
      if (it.status === "done" && it.outSize != null) {
        outSum += it.outSize;
        doneCount++;
      }
    });

    if ($("#kpiPdfCount")) $("#kpiPdfCount").textContent = state.items.length + (state.items.length === 1 ? " PDF" : " PDFs");
    if ($("#kpiPdfOrig")) $("#kpiPdfOrig").textContent = bytes(origSum);
    if ($("#kpiPdfNew")) $("#kpiPdfNew").textContent = doneCount ? bytes(outSum) : "--";

    var totalSavedPct = (doneCount && origSum > 0) ? (((origSum - outSum) / origSum) * 100) : 0;
    if ($("#kpiPdfSaved")) {
      $("#kpiPdfSaved").textContent = doneCount ? (totalSavedPct > 0 ? "-" + totalSavedPct.toFixed(1) + "%" : "0.0%") : "--";
    }
    if (zipBtn) zipBtn.hidden = doneCount < 2;

    if (!list) return;
    list.innerHTML = state.items.map(function (it) {
      var thumbHtml = it.thumbUrl
        ? '<img class="thumb" src="' + it.thumbUrl + '" alt="Page 1 of ' + esc(it.name) + '">'
        : '<span class="thumb empty">PDF</span>';

      var pagesTxt = it.pages ? it.pages + (it.pages === 1 ? " page" : " pages") : "Reading PDF...";
      var pillHtml = '<span class="pill ok">✓ Uploaded · Ready</span>';
      var sizeHtml = '<span>' + bytes(it.orig) + '</span>';
      var actionsHtml = '<button type="button" class="gh small" data-rm="' + it.id + '">Remove</button>';

      if (it.status === "working") {
        pillHtml = '<span class="pill warn"><span class="spinner"></span>Compressing...</span>';
      } else if (it.status === "error") {
        pillHtml = '<span class="pill bad">Error</span>';
        sizeHtml = '<span style="color:var(--bad)">' + esc(it.err || "Failed") + '</span>';
      } else if (it.status === "done") {
        var diff = it.orig - it.outSize;
        var pct = it.orig > 0 ? ((diff / it.orig) * 100).toFixed(1) : "0.0";
        if (it.targetMissed) {
          pillHtml = '<span class="pill warn">Best fit (' + bytes(it.outSize) + ')</span>';
        } else if (diff > 0) {
          pillHtml = '<span class="pill ok">✓ Saved ' + pct + '%</span>';
        } else {
          pillHtml = '<span class="pill ok">✓ Already Optimal</span>';
        }
        sizeHtml =
          '<span>' + bytes(it.orig) + '</span>' +
          '<span class="arrow">&rarr;</span>' +
          '<b>' + bytes(it.outSize) + '</b>';
        actionsHtml =
          '<a class="go small" href="' + it.url + '" download="' + esc(it.outName) + '">Download PDF</a>' +
          '<button type="button" class="gh small" data-rm="' + it.id + '">Remove</button>';
      }

      return (
        '<li class="row">' +
          thumbHtml +
          '<div class="meta">' +
            '<p class="name">' + esc(it.name) + ' ' + pillHtml + '</p>' +
            '<p class="sub">' + esc(pagesTxt) + (it.method ? ' &middot; ' + esc(it.method) : '') + '</p>' +
          '</div>' +
          '<div class="sizes">' + sizeHtml + '</div>' +
          '<div class="actions btns">' + actionsHtml + '</div>' +
        '</li>'
      );
    }).join("");
  }

  // Sync UI Controls
  function syncPresetUI(mode) {
    var p = MODE_PRESETS[mode];
    if (!p) return;
    if ($("#pdfModeHint")) $("#pdfModeHint").textContent = p.hint;
    if (mode !== "custom") {
      state.q = p.q;
      state.scale = p.scale;
      state.smartRaster = p.smartRaster;
      state.stripMeta = p.stripMeta;
      if ($("#pdfQ")) $("#pdfQ").value = p.q;
      if ($("#pdfQv")) $("#pdfQv").textContent = p.q;
      if ($("#pdfSmartRaster")) $("#pdfSmartRaster").checked = p.smartRaster;
      if ($("#pdfStripMeta")) $("#pdfStripMeta").checked = p.stripMeta;
      $$("#pdfDpiChips .chip").forEach(function (c) {
        var on = parseFloat(c.dataset.scale) === p.scale;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", String(on));
      });
    }
  }

  $$('input[name="pdfMode"]').forEach(function (r) {
    r.addEventListener("change", function () {
      state.mode = r.value;
      syncPresetUI(state.mode);
      schedule();
    });
  });

  var qSlider = $("#pdfQ");
  if (qSlider) {
    qSlider.addEventListener("input", function () {
      state.q = parseInt(qSlider.value, 10) || 78;
      if ($("#pdfQv")) $("#pdfQv").textContent = state.q;
      state.mode = "custom";
      var cust = $('input[name="pdfMode"][value="custom"]');
      if (cust) cust.checked = true;
      schedule();
    });
  }

  $$("#pdfTargetChips .target-size-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $$("#pdfTargetChips .target-size-btn").forEach(function (b) {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      var kb = parseInt(btn.dataset.targetKb, 10);
      state.targetKb = kb > 0 ? kb : null;
      if ($("#pdfTargetKb")) $("#pdfTargetKb").value = state.targetKb || "";
      if (state.targetKb) TK.toast("Target max size set to " + (state.targetKb >= 1024 ? (state.targetKb / 1024) + " MB" : state.targetKb + " KB"), "success");
      schedule();
    });
  });

  var targetKbInp = $("#pdfTargetKb");
  if (targetKbInp) {
    targetKbInp.addEventListener("input", function () {
      var val = parseInt(targetKbInp.value, 10);
      state.targetKb = val > 0 ? val : null;
      $$("#pdfTargetChips .target-size-btn").forEach(function (b) {
        var on = (parseInt(b.dataset.targetKb, 10) || 0) === (val || 0);
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      schedule();
    });
  }

  $$("#pdfDpiChips .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $$("#pdfDpiChips .chip").forEach(function (b) {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.scale = parseFloat(btn.dataset.scale);
      state.mode = "custom";
      var cust = $('input[name="pdfMode"][value="custom"]');
      if (cust) cust.checked = true;
      schedule();
    });
  });

  if ($("#pdfStripMeta")) $("#pdfStripMeta").addEventListener("change", function (e) { state.stripMeta = e.target.checked; schedule(); });
  if ($("#pdfGrayscale")) $("#pdfGrayscale").addEventListener("change", function (e) { state.grayscale = e.target.checked; schedule(); });
  if ($("#pdfSmartRaster")) $("#pdfSmartRaster").addEventListener("change", function (e) { state.smartRaster = e.target.checked; schedule(); });
  if ($("#pdfAutoRun")) $("#pdfAutoRun").addEventListener("change", function (e) { state.autoRun = e.target.checked; });

  if ($("#compressPdfActionBtn")) $("#compressPdfActionBtn").addEventListener("click", processAll);
  if ($("#compressPdfReRunBtn")) $("#compressPdfReRunBtn").addEventListener("click", processAll);

  if ($("#compressPdfClearBtn")) {
    $("#compressPdfClearBtn").addEventListener("click", function () {
      state.runId++;
      state.items.forEach(function (it) { if (it.url) try { URL.revokeObjectURL(it.url); } catch (e) {} });
      state.items = [];
      var drop = $("#compressPdfDrop");
      if (drop) {
        drop.classList.remove("has-file");
        var strongEl = drop.querySelector("strong");
        if (strongEl && strongEl.dataset.origLabel) strongEl.textContent = strongEl.dataset.origLabel;
      }
      $$(".tk-upload-receipt").forEach(function (r) { r.remove(); });
      render();
    });
  }

  if ($("#compressPdfZipBtn")) {
    $("#compressPdfZipBtn").addEventListener("click", async function () {
      if (!window.JSZip) {
        TK.toast("ZIP library still loading.", "error");
        return;
      }
      var done = state.items.filter(function (x) { return x.status === "done" && x.out; });
      if (!done.length) return;
      var btn = $("#compressPdfZipBtn");
      btn.disabled = true;
      btn.textContent = "Building ZIP...";
      try {
        var zip = new window.JSZip();
        done.forEach(function (it) { zip.file(it.outName, it.out); });
        var zipBlob = await zip.generateAsync({ type: "blob" });
        TK.save("toolswick-compressed-pdfs.zip", zipBlob);
        TK.toast("Downloaded ZIP with " + done.length + " PDFs.", "success");
      } catch (e) {
        TK.toast("Could not generate ZIP.", "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Download All as ZIP";
      }
    });
  }

  var listEl = $("#compressPdfList");
  if (listEl) {
    listEl.addEventListener("click", function (e) {
      var rm = e.target.closest("[data-rm]");
      if (!rm) return;
      var id = parseInt(rm.getAttribute("data-rm"), 10);
      state.items = state.items.filter(function (it) {
        if (it.id === id && it.url) try { URL.revokeObjectURL(it.url); } catch (ex) {}
        return it.id !== id;
      });
      render();
    });
  }

  var drop = $("#compressPdfDrop");
  if (drop) {
    TK.dropzone(drop, addFiles, function (f) {
      return f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
    });
  }

  syncPresetUI("balanced");
  render();
})();
