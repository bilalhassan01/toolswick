// webp-to-png.v2.js — WebP Converter with Format, Quality & Max Width Resize
(function () {
  "use strict";
  function init() {
    var fileInp = document.getElementById("w2pFile");
    var dropZone = document.getElementById("w2pDrop");
    var workspace = document.getElementById("w2pWorkspace");
    var preview = document.getElementById("w2pPreview");
    var infoEl = document.getElementById("w2pInfo");
    var downloadBtn = document.getElementById("w2pDownloadBtn");
    var resetBtn = document.getElementById("w2pResetBtn");
    var fmtSel = document.getElementById("w2pFormat");
    var qInp = document.getElementById("w2pQuality");
    var qOut = document.getElementById("w2pQv");
    var mwInp = document.getElementById("w2pMaxW");
    if (!fileInp || !dropZone) return;

    var loadedImg = null, originalName = "image.webp", outputUrl = null;

    function renderConvert() {
      if (!loadedImg) return;
      var mime = fmtSel ? fmtSel.value : "image/png";
      var ext = mime === "image/jpeg" ? "jpg" : (mime === "image/webp" ? "webp" : "png");
      var q = (qInp ? parseInt(qInp.value, 10) : 92) / 100;
      var maxW = mwInp ? parseInt(mwInp.value, 10) : 0;
      var w = loadedImg.naturalWidth || loadedImg.width;
      var h = loadedImg.naturalHeight || loadedImg.height;
      if (maxW > 0 && w > maxW) {
        h = Math.max(1, Math.round(h * (maxW / w)));
        w = maxW;
      }
      var canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext("2d");
      if (mime === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(loadedImg, 0, 0, w, h);
      canvas.toBlob(function (blob) {
        if (!blob) return;
        if (outputUrl) URL.revokeObjectURL(outputUrl);
        outputUrl = URL.createObjectURL(blob);
        if (preview) preview.src = outputUrl;
        if (infoEl) infoEl.textContent = w + " × " + h + " px · " + TK.bytes(blob.size) + " " + ext.toUpperCase();
        if (downloadBtn) downloadBtn.textContent = "Download " + ext.toUpperCase();
        TK.setStep(3);
      }, mime, mime === "image/png" ? undefined : q);
    }

    function handleFile(file) {
      if (!file) return;
      originalName = file.name;
      dropZone.style.display = "none";
      if (workspace) workspace.style.display = "block";
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        loadedImg = img;
        renderConvert();
      };
      img.src = url;
    }

    TK.dropzone(dropZone, function (files) { handleFile(files[0]); });
    [fmtSel, qInp, mwInp].forEach(function (el) {
      if (el) el.addEventListener("input", function () {
        if (qOut && qInp) qOut.textContent = qInp.value;
        renderConvert();
      });
    });
    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        if (!outputUrl) return;
        var mime = fmtSel ? fmtSel.value : "image/png";
        var ext = mime === "image/jpeg" ? "jpg" : (mime === "image/webp" ? "webp" : "png");
        var a = document.createElement("a");
        a.href = outputUrl;
        a.download = TK.baseName(originalName) + "." + ext;
        a.click();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        loadedImg = null;
        if (workspace) workspace.style.display = "none";
        if (dropZone) { dropZone.style.display = "flex"; dropZone.classList.remove("has-file"); }
        TK.setStep(1);
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
