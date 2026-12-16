// pdf-merge.v2.js — Multi-PDF Merger with Sort, Reverse, Blank Separator & Metadata Strip
(function () {
  "use strict";
  var $ = TK.$, items = [];
  var queueVersion = 0, clearVersion = 0;
  var merging = false, downloadUrl = null;

  var listEl = $("#list");
  var draw = TK.orderedList(listEl, items, function (it) {
    return {
      title: it.name,
      sub: it.pages + (it.pages === 1 ? " page" : " pages") + " · " + TK.bytes(it.size)
    };
  }, function () {
    queueVersion++;
    clearDownload();
    update();
  });

  function clearDownload() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
    var section = $("#downloadSection"), link = $("#downloadLink");
    if (section) section.hidden = true;
    if (link) link.removeAttribute("href");
  }

  function update() {
    var totalPages = items.reduce(function (s, i) { return s + i.pages; }, 0);
    if ($("#summary")) $("#summary").hidden = !items.length;
    if ($("#mergeOptionsBar")) $("#mergeOptionsBar").hidden = !items.length;
    if ($("#totals")) {
      $("#totals").textContent = items.length + (items.length === 1 ? " document" : " documents") + " · " + totalPages + " total pages";
    }
    var mergeBtn = $("#mergeBtn");
    if (mergeBtn) {
      mergeBtn.disabled = merging || items.length < 2;
      mergeBtn.textContent = merging ? "Merging PDFs…" : (items.length < 2 ? "Add at least two PDFs" : "Merge " + items.length + " PDFs");
    }
  }

  async function add(files) {
    var version = clearVersion;
    var additions = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      try {
        var isPdf = await TK.checkMagicBytes(f, "pdf");
        if (version !== clearVersion) return;
        if (!isPdf && !/\.pdf$/i.test(f.name)) {
          TK.toast("File " + (f.name || "") + " is not a valid PDF.", "error");
          continue;
        }
        var buf = await f.arrayBuffer();
        var doc = await window.PDFLib.PDFDocument.load(buf);
        if (version !== clearVersion) return;
        additions.push({
          name: TK.sanitizeFileName(f.name || "document.pdf", "pdf"),
          file: f,
          size: f.size,
          pages: doc.getPageCount()
        });
      } catch (e) {
        if (version !== clearVersion) return;
        TK.toast((f.name || "File") + " could not be opened (encrypted or corrupt).", "error");
      }
    }
    if (additions.length) {
      additions.forEach(function (item) { items.push(item); });
      draw();
    }
  }

  if ($("#mergeSortBtn")) {
    $("#mergeSortBtn").addEventListener("click", function () {
      items.sort(function (a, b) { return a.name.localeCompare(b.name); });
      draw();
      TK.toast("Sorted PDFs alphabetically.", "success");
    });
  }
  if ($("#mergeReverseBtn")) {
    $("#mergeReverseBtn").addEventListener("click", function () {
      items.reverse();
      draw();
      TK.toast("Reversed PDF order.", "success");
    });
  }

  var mergeBtn = $("#mergeBtn");
  if (mergeBtn) {
    mergeBtn.addEventListener("click", async function () {
      if (merging || items.length < 2) return;
      var documents = items.slice();
      var version = queueVersion;
      merging = true;
      clearDownload();
      update();

      try {
        var mergedDoc = await window.PDFLib.PDFDocument.create();
        var addBlank = $("#mergeBlankSep") && $("#mergeBlankSep").checked;
        var stripMeta = $("#mergeStripMeta") && $("#mergeStripMeta").checked;

        for (var i = 0; i < documents.length; i++) {
          if (version !== queueVersion) return;
          var buf = await documents[i].file.arrayBuffer();
          var srcDoc = await window.PDFLib.PDFDocument.load(buf);
          var copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
          for (var p = 0; p < copiedPages.length; p++) mergedDoc.addPage(copiedPages[p]);
          if (addBlank && i < documents.length - 1 && copiedPages.length) {
            var lastSz = copiedPages[copiedPages.length - 1].getSize();
            mergedDoc.addPage([lastSz.width, lastSz.height]);
          }
        }
        if (stripMeta) {
          mergedDoc.setTitle("");
          mergedDoc.setAuthor("");
          mergedDoc.setProducer("Toolswick");
        }
        var mergedBytes = await mergedDoc.save({ useObjectStreams: true });
        if (version !== queueVersion) return;
        var blob = new Blob([mergedBytes], { type: "application/pdf" });
        downloadUrl = URL.createObjectURL(blob);
        var outFile = (($("#mergeOutName") || {}).value || "toolswick-merged.pdf").trim();
        if (!/\.pdf$/i.test(outFile)) outFile += ".pdf";

        var dlSection = $("#downloadSection"), dlLink = $("#downloadLink");
        if (dlLink) {
          dlLink.href = downloadUrl;
          dlLink.download = TK.sanitizeFileName(outFile, "pdf");
          dlLink.textContent = "Download Merged PDF (" + TK.bytes(mergedBytes.length) + ")";
          dlLink.click();
        }
        if (dlSection) dlSection.hidden = false;
        TK.setStep(3);
        TK.toast("Merged " + documents.length + " PDFs!", "success");
      } catch (err) {
        TK.toast((err && err.message) || "Failed to merge PDFs.", "error");
      } finally {
        merging = false;
        update();
      }
    });
  }

  if ($("#clearBtn")) {
    $("#clearBtn").addEventListener("click", function () {
      clearVersion++;
      items.length = 0;
      clearDownload();
      draw();
      TK.setStep(1);
    });
  }

  if ($("#drop")) {
    TK.dropzone($("#drop"), add, function (f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name); });
  }
  update();
})();
