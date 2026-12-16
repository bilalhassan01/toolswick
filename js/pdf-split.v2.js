// pdf-split.v2.js — Split PDF by Range, Fixed N-Page Chunks, or Individual Pages
(function () {
  "use strict";
  var $ = TK.$, $$ = TK.$$, cur = null;

  function parseRanges(text, maxPages) {
    var out = [], seen = {};
    if (!text || typeof text !== "string") throw new Error("Enter page numbers or ranges, e.g. 1-3, 5.");
    var parts = text.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) throw new Error("Enter page numbers or ranges.");
    parts.forEach(function (part) {
      var match = /^(\d+)\s*-\s*(\d+)$/.exec(part);
      var start, end;
      if (match) { start = parseInt(match[1], 10); end = parseInt(match[2], 10); }
      else if (/^\d+$/.test(part)) { start = end = parseInt(part, 10); }
      else { throw new Error('"' + part + '" is not a valid page number or range.'); }
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) throw new Error("Pages must be between 1 and " + maxPages + ".");
      var step = start <= end ? 1 : -1;
      for (var n = start; n !== end + step; n += step) {
        if (!seen[n]) { seen[n] = true; out.push(n - 1); }
      }
    });
    return out;
  }

  function show() {
    if ($("#panel")) $("#panel").hidden = !cur;
    if (!cur) return;
    if ($("#fileinfo")) $("#fileinfo").textContent = cur.name + " · " + cur.pages + (cur.pages === 1 ? " page" : " pages") + " · " + TK.bytes(cur.size);
    if ($("#ranges")) $("#ranges").placeholder = "e.g. 1-" + Math.min(3, cur.pages) + ", " + cur.pages;
  }

  async function load(files) {
    var f = files[0];
    if (!f) return;
    try {
      var isPdf = await TK.checkMagicBytes(f, "pdf");
      if (!isPdf && !/\.pdf$/i.test(f.name)) { TK.toast("Not a valid PDF file.", "error"); return; }
      var buf = await f.arrayBuffer();
      var doc = await window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
      cur = { name: TK.sanitizeFileName(f.name || "document.pdf", "pdf"), file: f, size: f.size, pages: doc.getPageCount() };
      if ($("#err")) $("#err").textContent = "";
    } catch (e) {
      cur = null;
      TK.toast("Could not open PDF (encrypted or corrupt).", "error");
    }
    show();
  }

  function getMode() {
    var checked = $('input[name="mode"]:checked');
    return checked ? checked.value : "extract";
  }

  $$('input[name="mode"]').forEach(function (r) {
    r.addEventListener("change", function () {
      var m = getMode();
      if ($("#rangeBox")) $("#rangeBox").hidden = m !== "extract";
      if ($("#chunkBox")) $("#chunkBox").hidden = m !== "chunks";
      if ($("#goBtn")) {
        $("#goBtn").textContent = m === "extract" ? "Extract & Download PDF" : (m === "chunks" ? "Split into Chunks (ZIP)" : "Split All Pages to ZIP");
      }
    });
  });

  $$("#splitQuickChips .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!cur) return;
      var p = btn.dataset.preset, n = cur.pages, arr = [];
      if (p === "odd") { for (var i = 1; i <= n; i += 2) arr.push(i); }
      else if (p === "even") { for (var j = 2; j <= n; j += 2) arr.push(j); }
      else if (p === "half1") { arr.push("1-" + Math.max(1, Math.floor(n / 2))); }
      else if (p === "half2") { arr.push(Math.min(n, Math.floor(n / 2) + 1) + "-" + n); }
      else if (p === "reverse") { arr.push(n + "-1"); }
      if ($("#ranges")) $("#ranges").value = arr.join(", ");
    });
  });

  if ($("#goBtn")) {
    $("#goBtn").addEventListener("click", async function () {
      if (!cur) return;
      var btn = this, origLabel = btn.textContent;
      btn.disabled = true; btn.textContent = "Processing PDF…";
      if ($("#err")) $("#err").textContent = "";
      try {
        var buf = await cur.file.arrayBuffer();
        var srcDoc = await window.PDFLib.PDFDocument.load(buf);
        var customPref = ($("#splitPrefix") && $("#splitPrefix").value.trim()) ? TK.sanitizeFileName($("#splitPrefix").value.trim()) : TK.baseName(cur.name);
        var mode = getMode();
        var dlSection = $("#downloadSection"), dlLink = $("#downloadLink");

        if (mode === "extract") {
          var indices = parseRanges($("#ranges").value, cur.pages);
          var outDoc = await window.PDFLib.PDFDocument.create();
          var copied = await outDoc.copyPages(srcDoc, indices);
          copied.forEach(function (p) { outDoc.addPage(p); });
          var outBytes = await outDoc.save();
          var url = URL.createObjectURL(new Blob([outBytes], { type: "application/pdf" }));
          dlLink.href = url;
          dlLink.download = customPref + "-extracted.pdf";
          dlLink.textContent = "Download Extracted PDF (" + TK.bytes(outBytes.length) + ")";
          dlLink.click();
          if (dlSection) dlSection.hidden = false;
          TK.toast("Extracted " + indices.length + " page(s).", "success");
        } else {
          if (!window.JSZip) throw new Error("ZIP library still loading.");
          var zip = new window.JSZip();
          var step = mode === "chunks" ? Math.max(1, parseInt(($("#chunkSize") || {}).value || "2", 10)) : 1;
          var partNum = 1;
          for (var i = 0; i < cur.pages; i += step) {
            var chunkIndices = [];
            for (var k = i; k < Math.min(cur.pages, i + step); k++) chunkIndices.push(k);
            var cDoc = await window.PDFLib.PDFDocument.create();
            var pages = await cDoc.copyPages(srcDoc, chunkIndices);
            pages.forEach(function (p) { cDoc.addPage(p); });
            var cBytes = await cDoc.save();
            zip.file(customPref + "-part-" + String(partNum++).padStart(3, "0") + ".pdf", cBytes);
          }
          var zipBlob = await zip.generateAsync({ type: "blob" });
          dlLink.href = URL.createObjectURL(zipBlob);
          dlLink.download = customPref + "-split.zip";
          dlLink.textContent = "Download ZIP (" + (partNum - 1) + " PDFs)";
          dlLink.click();
          if (dlSection) dlSection.hidden = false;
          TK.toast("Split into " + (partNum - 1) + " PDFs in ZIP.", "success");
        }
        TK.setStep(3);
      } catch (err) {
        if ($("#err")) $("#err").textContent = err.message || "Failed to split PDF.";
        TK.toast(err.message || "Failed to split PDF.", "error");
      } finally {
        btn.disabled = false; btn.textContent = origLabel;
      }
    });
  }

  if ($("#clearBtn")) {
    $("#clearBtn").addEventListener("click", function () {
      cur = null;
      if ($("#ranges")) $("#ranges").value = "";
      if ($("#downloadSection")) $("#downloadSection").hidden = true;
      show();
      TK.setStep(1);
    });
  }
  if ($("#drop")) TK.dropzone($("#drop"), load, function (f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name); });
  show();
})();
