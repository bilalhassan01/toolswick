/* Toolswick Extract PDF Pages Tool - 100% Client-Side.
   Extracts selected pages or page ranges into a new PDF document directly in browser memory. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfBytes = null;
  var fileName = "document.pdf";
  var totalPages = 0;
  var selectedPages = new Set(); // 1-based page indices

  window.addEventListener("DOMContentLoaded", init);

  function init() {
    initDropzone();
    initControls();
  }

  function initDropzone() {
    var drop = $("dropZone");
    var fileInput = $("fileInput");
    if (!drop || !fileInput) return;

    drop.addEventListener("click", function(e) { if (drop.tagName !== "LABEL" && e.target.tagName !== "INPUT") fileInput.click(); });

    fileInput.addEventListener("change", function(e) {
      if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
    });

    drop.addEventListener("dragover", function(e) {
      e.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", function() {
      drop.classList.remove("over");
    });
    drop.addEventListener("drop", function(e) {
      e.preventDefault();
      drop.classList.remove("over");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });
  }

  function handleFile(file) {
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
      TK.toast("Please select a valid PDF file.", "error");
      return;
    }
    fileName = file.name;

    var reader = new FileReader();
    reader.onload = function(e) {
      pdfBytes = new Uint8Array(e.target.result);
      inspectPdf();
    };
    reader.readAsArrayBuffer(file);
  }

  function inspectPdf() {
    if (!window.PDFLib) {
      TK.toast("PDF library is loading, please wait a moment.", "error");
      return;
    }

    window.PDFLib.PDFDocument.load(pdfBytes).then(function(doc) {
      totalPages = doc.getPageCount();
      selectedPages = new Set([1]); // default select first page

      $("toolWorkspace").style.display = "block";
      $("dropZone").style.display = "none";
      $("fileInfoBar").textContent = fileName + " · " + totalPages + (totalPages === 1 ? " page" : " pages");
      updateUI();
    }).catch(function(err) {
      console.error(err);
      TK.toast("Failed to read PDF: " + err.message, "error");
    });
  }

  function renderGrid() {
    var grid = $("pageGrid");
    if (!grid) return;
    var html = [];

    for (var i = 1; i <= totalPages; i++) {
      var isSelected = selectedPages.has(i);
      html.push(
        '<button type="button" class="pdf-extract-card' + (isSelected ? " selected" : "") + '" data-page="' + i + '">' +
          '<span class="extract-badge">' + (isSelected ? "✓ Selected" : "+ Click to Select") + "</span>" +
          '<div class="page-visual-box">' +
            '<span class="page-num">' + i + "</span>" +
          "</div>" +
          '<span class="card-caption">Page ' + i + "</span>" +
        "</button>"
      );
    }
    grid.innerHTML = html.join("");

    var cards = grid.querySelectorAll(".pdf-extract-card");
    cards.forEach(function(card) {
      card.addEventListener("click", function() {
        var p = parseInt(card.dataset.page, 10);
        if (selectedPages.has(p)) {
          selectedPages.delete(p);
        } else {
          selectedPages.add(p);
        }
        updateUI();
      });
    });
  }

  function syncTextInput() {
    var input = $("pageRangeInput");
    if (!input) return;
    var sorted = Array.from(selectedPages).sort(function(a, b) { return a - b; });
    input.value = sorted.join(", ");
  }

  function parseTextInput() {
    var input = $("pageRangeInput");
    if (!input) return;
    var val = input.value.trim();
    if (!val) {
      selectedPages.clear();
      updateUI();
      return;
    }

    var newSet = new Set();
    var parts = val.split(",");
    parts.forEach(function(part) {
      var p = part.trim();
      if (p.indexOf("-") !== -1) {
        var range = p.split("-");
        var start = parseInt(range[0], 10);
        var end = parseInt(range[1], 10);
        if (!isNaN(start) && !isNaN(end)) {
          var low = Math.max(1, Math.min(start, end));
          var high = Math.min(totalPages, Math.max(start, end));
          for (var i = low; i <= high; i++) newSet.add(i);
        }
      } else {
        var num = parseInt(p, 10);
        if (!isNaN(num) && num >= 1 && num <= totalPages) newSet.add(num);
      }
    });

    selectedPages = newSet;
    renderGrid();
    updateSummary();
  }

  function updateSummary() {
    var count = selectedPages.size;
    $("selectedCountLabel").textContent = count;
    $("btnExtract").disabled = (count === 0);
  }

  function updateUI() {
    renderGrid();
    syncTextInput();
    updateSummary();
  }

  function initControls() {
    $("pageRangeInput").addEventListener("change", parseTextInput);

    $("btnSelectAll").addEventListener("click", function() {
      for (var i = 1; i <= totalPages; i++) selectedPages.add(i);
      updateUI();
    });

    $("btnClearSelection").addEventListener("click", function() {
      selectedPages.clear();
      updateUI();
    });

    $("btnSelectOdd").addEventListener("click", function() {
      selectedPages.clear();
      for (var i = 1; i <= totalPages; i += 2) selectedPages.add(i);
      updateUI();
    });

    $("btnSelectEven").addEventListener("click", function() {
      selectedPages.clear();
      for (var i = 2; i <= totalPages; i += 2) selectedPages.add(i);
      updateUI();
    });

    $("btnExtract").addEventListener("click", processExtract);
    $("btnReset").addEventListener("click", function() {
      pdfBytes = null;
      $("toolWorkspace").style.display = "none";
      $("dropZone").style.display = "block";
    });
  }

  function processExtract() {
    if (selectedPages.size === 0) {
      TK.toast("Please select at least one page to extract.", "error");
      return;
    }

    var btn = $("btnExtract");
    btn.disabled = true;
    btn.textContent = "Extracting Pages...";

    var sortedPages = Array.from(selectedPages).sort(function(a, b) { return a - b; });
    var zeroBasedIndices = sortedPages.map(function(p) { return p - 1; });

    window.PDFLib.PDFDocument.load(pdfBytes).then(function(srcDoc) {
      return window.PDFLib.PDFDocument.create().then(function(newDoc) {
        return newDoc.copyPages(srcDoc, zeroBasedIndices).then(function(copiedPages) {
          copiedPages.forEach(function(cp) {
            newDoc.addPage(cp);
          });
          return newDoc.save();
        });
      });
    }).then(function(outBytes) {
      btn.disabled = false;
      btn.textContent = "Extract & Download PDF";

      var blob = new Blob([outBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = fileName.replace(/\.pdf$/i, "") + "-extracted.pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Extract & Download PDF";
      TK.toast("Extraction failed: " + err.message, "error");
    });
  }

})();
