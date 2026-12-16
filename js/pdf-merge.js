/* Toolswick PDF Merge Tool - 100% Client-Side.
   Combines multiple PDF documents in browser memory. Zero uploads. */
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
    var summaryEl = $("#summary");
    if (summaryEl) summaryEl.hidden = !items.length;

    var totalsEl = $("#totals");
    if (totalsEl) {
      totalsEl.textContent = items.length + (items.length === 1 ? " document" : " documents") + " · " + totalPages + " total pages";
    }

    var mergeBtn = $("#mergeBtn");
    if (mergeBtn) {
      mergeBtn.disabled = merging || items.length < 2;
      if (merging) {
        mergeBtn.textContent = "Merging PDFs…";
      } else {
        mergeBtn.textContent = items.length < 2 ? "Add at least two PDFs to merge" : "Merge " + items.length + " PDFs";
      }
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
        var pageCount = doc.getPageCount();

        additions.push({
          name: TK.sanitizeFileName(f.name || "document.pdf", "pdf"),
          file: f,
          size: f.size,
          pages: pageCount
        });
      } catch (e) {
        if (version !== clearVersion) return;
        TK.toast((f.name || "File") + " could not be opened. It may be password-protected or corrupt.", "error");
      }
    }
    if (additions.length) {
      additions.forEach(function (item) { items.push(item); });
      draw();
    }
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

        for (var i = 0; i < documents.length; i++) {
          if (version !== queueVersion) return;
          var buf = await documents[i].file.arrayBuffer();
          var srcDoc = await window.PDFLib.PDFDocument.load(buf);
          var indices = srcDoc.getPageIndices();
          var copiedPages = await mergedDoc.copyPages(srcDoc, indices);
          for (var p = 0; p < copiedPages.length; p++) {
            mergedDoc.addPage(copiedPages[p]);
          }
        }

        var mergedBytes = await mergedDoc.save();
        if (version !== queueVersion) return;
        var blob = new Blob([mergedBytes], { type: "application/pdf" });
        downloadUrl = URL.createObjectURL(blob);
        var dlSection = $("#downloadSection");
        var dlLink = $("#downloadLink");
        if (dlLink) {
          dlLink.href = downloadUrl;
          dlLink.download = "toolswick-merged.pdf";
          dlLink.className = "btn btn-primary";
          dlLink.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download Merged PDF (' + TK.bytes(mergedBytes.length) + ')';
          dlLink.click();
        }
        if (dlSection) dlSection.hidden = false;
        TK.toast("Merged PDF ready (" + TK.bytes(mergedBytes.length) + ").", "success");
      } catch (err) {
        if (version === queueVersion) {
          TK.toast("An error occurred while merging. Please verify that files are unencrypted.", "error");
        }
      } finally {
        merging = false;
        update();
      }
    });
  }

  var clearBtn = $("#clearBtn");
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      clearVersion++;
      items.length = 0;
      draw();
    });
  }

  var drop = $("#drop");
  if (drop) {
    TK.dropzone(drop, add, function (f) {
      return f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    });
  }

  update();
})();
