// pdf-to-image.v2.js — Client-Side PDF to JPG/PNG/WebP Converter with Quality & Page Range
(function () {
  "use strict";
  var dropZone = document.getElementById("pdfImgDrop");
  var fileInput = document.getElementById("pdfImgFile");
  var optionsBox = document.getElementById("pdfImgOptions");
  var fileInfo = document.getElementById("pdfImgFileInfo");
  var convertBtn = document.getElementById("pdfImgActionBtn");
  var progressBox = document.getElementById("pdfImgProgress");
  var progressBar = document.getElementById("pdfImgProgressBar");
  var statusMsg = document.getElementById("pdfImgStatus");
  var resultsGrid = document.getElementById("pdfImgResultsGrid");
  var zipDownloadBtn = document.getElementById("pdfImgZipBtn");
  var qSlider = document.getElementById("pdfImgQ");
  var qOut = document.getElementById("pdfImgQv");

  var currentBuffer = null;
  var currentFile = null;
  var totalDocPages = 0;
  var renderedPages = [];

  if (!dropZone || !fileInput) return;

  if (qSlider && qOut) {
    qSlider.addEventListener("input", function () { qOut.textContent = qSlider.value; });
  }

  function initWorker() {
    if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
    }
  }

  function parsePageList(raw, maxP) {
    var txt = (raw || "").trim();
    if (!txt) {
      var all = [];
      for (var i = 1; i <= maxP; i++) all.push(i);
      return all;
    }
    var seen = {}, out = [];
    txt.split(",").forEach(function (part) {
      part = part.trim();
      if (!part) return;
      var m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      if (m) {
        var a = Math.max(1, parseInt(m[1], 10)), b = Math.min(maxP, parseInt(m[2], 10));
        for (var k = a; k <= b; k++) { if (!seen[k]) { seen[k] = true; out.push(k); } }
      } else if (/^\d+$/.test(part)) {
        var n = parseInt(part, 10);
        if (n >= 1 && n <= maxP && !seen[n]) { seen[n] = true; out.push(n); }
      }
    });
    return out;
  }

  async function handleFile(file) {
    if (!file || !/\.pdf$/i.test(file.name || "")) {
      TK.toast("Please select a valid PDF file.", "error");
      return;
    }
    currentFile = file;
    currentBuffer = await file.arrayBuffer();
    initWorker();
    totalDocPages = 0;
    if (window.pdfjsLib) {
      try {
        var doc = await window.pdfjsLib.getDocument({ data: currentBuffer.slice(0) }).promise;
        totalDocPages = doc.numPages;
      } catch (e) {}
    }
    fileInfo.textContent = file.name + " (" + TK.bytes(file.size) + (totalDocPages ? " · " + totalDocPages + " pages" : "") + ")";
    optionsBox.hidden = false;
    resultsGrid.innerHTML = "";
    zipDownloadBtn.hidden = true;
    statusMsg.textContent = "PDF loaded and ready to convert.";
    convertBtn.disabled = false;
    TK.setStep(2);
  }

  TK.dropzone(dropZone, function (files) { handleFile(files[0]); }, function (f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name || ""); });

  convertBtn.addEventListener("click", async function () {
    if (!currentBuffer) return;
    if (!window.pdfjsLib) { TK.toast("PDF renderer loading, retry.", "error"); return; }
    initWorker();
    var format = (document.getElementById("pdfImgFormat") || {}).value || "jpeg";
    var mime = format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
    var ext = format === "png" ? "png" : format === "webp" ? "webp" : "jpg";
    var scale = parseFloat((document.getElementById("pdfImgScale") || {}).value || "1.5") || 1.5;
    var qVal = (parseInt(qSlider ? qSlider.value : "92", 10) || 92) / 100;

    convertBtn.disabled = true;
    progressBox.hidden = false;
    progressBar.style.width = "0%";
    resultsGrid.innerHTML = "";
    renderedPages = [];
    zipDownloadBtn.hidden = true;

    try {
      var pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(currentBuffer.slice(0)) }).promise;
      var targets = parsePageList((document.getElementById("pdfImgRange") || {}).value, pdf.numPages);
      if (!targets.length) throw new Error("No valid pages matched the specified page range.");

      for (var idx = 0; idx < targets.length; idx++) {
        var pageNum = targets[idx];
        var page = await pdf.getPage(pageNum);
        var viewport = page.getViewport({ scale: scale });
        var canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        var ctx = canvas.getContext("2d");
        if (mime === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;

        var blob = await new Promise(function (resolve) {
          canvas.toBlob(resolve, mime, format === "png" ? undefined : qVal);
        });
        var baseName = TK.baseName(currentFile.name);
        var pageFilename = baseName + "-page-" + pageNum + "." + ext;
        var pageUrl = URL.createObjectURL(blob);
        renderedPages.push({ num: pageNum, blob: blob, url: pageUrl, filename: pageFilename });

        var card = document.createElement("div");
        card.className = "card";
        card.style.cssText = "padding:10px;display:flex;flex-direction:column;gap:8px;align-items:center;";
        card.innerHTML =
          '<img src="' + pageUrl + '" alt="Page ' + pageNum + '" style="max-width:100%;max-height:160px;object-fit:contain;border-radius:4px;border:1px solid var(--line);">' +
          '<div class="mono" style="font-size:11.5px;font-weight:600;">Page ' + pageNum + ' &middot; ' + TK.bytes(blob.size) + '</div>' +
          '<a class="go small" style="width:100%" href="' + pageUrl + '" download="' + TK.esc(pageFilename) + '">Download ' + ext.toUpperCase() + '</a>';
        resultsGrid.appendChild(card);

        var pct = Math.round(((idx + 1) / targets.length) * 100);
        progressBar.style.width = pct + "%";
        statusMsg.textContent = "Converted " + (idx + 1) + " of " + targets.length + " pages (" + pct + "%)...";
      }
      statusMsg.textContent = "Converted " + targets.length + " page(s) to " + ext.toUpperCase() + "!";
      if (renderedPages.length > 1 && window.JSZip) zipDownloadBtn.hidden = false;
      TK.setStep(3);
      TK.toast("Converted " + targets.length + " PDF pages to " + ext.toUpperCase() + "!", "success");
    } catch (err) {
      statusMsg.textContent = "Error: " + (err.message || "Could not convert PDF");
      TK.toast(err.message || "Error converting PDF.", "error");
    } finally {
      convertBtn.disabled = false;
      progressBox.hidden = true;
    }
  });

  zipDownloadBtn.addEventListener("click", async function () {
    if (!renderedPages.length || !window.JSZip) return;
    zipDownloadBtn.disabled = true;
    zipDownloadBtn.textContent = "Generating ZIP...";
    try {
      var zip = new window.JSZip();
      renderedPages.forEach(function (p) { zip.file(p.filename, p.blob); });
      var zipBlob = await zip.generateAsync({ type: "blob" });
      TK.save(TK.baseName(currentFile.name) + "-images.zip", zipBlob);
      TK.toast("ZIP downloaded!", "success");
    } catch (e) {
      TK.toast("Failed to create ZIP.", "error");
    } finally {
      zipDownloadBtn.disabled = false;
      zipDownloadBtn.textContent = "Download All Pages as ZIP";
    }
  });
})();
