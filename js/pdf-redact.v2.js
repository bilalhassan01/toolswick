/* Toolswick Redact PDF Tool - 100% Client-Side.
   Permanently blanks out sensitive text and areas with black rectangles directly in browser memory. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfBytes = null;
  var fileName = "document.pdf";
  var pdfjsDoc = null;
  var currentPageNum = 1;
  var totalPages = 1;
  var pageScale = 1.0;

  // Redaction boxes stored per page: pageNumber -> array of {x, y, w, h}
  var redactions = {};
  var isDrawingBox = false;
  var startX = 0, startY = 0;
  var currentDraftBox = null;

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
      loadPdf();
    };
    reader.readAsArrayBuffer(file);
  }

  function loadPdf() {
    if (!window.pdfjsLib) {
      TK.toast("PDF.js library is loading, please wait a moment.", "error");
      return;
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";

    window.pdfjsLib.getDocument({ data: pdfBytes.slice(0) }).promise.then(function(doc) {
      pdfjsDoc = doc;
      totalPages = doc.numPages;
      currentPageNum = 1;
      redactions = {};

      $("toolWorkspace").style.display = "block";
      $("dropZone").style.display = "none";
      $("fileInfoBar").textContent = fileName + " · " + totalPages + (totalPages === 1 ? " page" : " pages");
      $("totalPagesLabel").textContent = totalPages;
      $("pageInput").value = 1;
      $("pageInput").max = totalPages;

      renderPage(currentPageNum);
    }).catch(function(err) {
      console.error(err);
      TK.toast("Failed to read PDF: " + err.message, "error");
    });
  }

  function renderPage(pageNum) {
    if (!pdfjsDoc) return;
    pdfjsDoc.getPage(pageNum).then(function(page) {
      var container = $("pdfPageContainer");
      var canvas = $("pdfPageCanvas");
      if (!canvas || !container) return;
      var ctx = canvas.getContext("2d");

      var unscaled = page.getViewport({ scale: 1 });
      var containerWidth = Math.min(container.clientWidth || 700, 750);
      pageScale = containerWidth / unscaled.width;
      var viewport = page.getViewport({ scale: pageScale });

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = viewport.width + "px";
      canvas.style.height = viewport.height + "px";

      var wrapper = $("pageCanvasWrapper");
      if (wrapper) {
        wrapper.style.width = viewport.width + "px";
        wrapper.style.height = viewport.height + "px";
      }

      page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function() {
        renderRedactionOverlays();
      });
    });
  }

  function initControls() {
    $("prevPageBtn").addEventListener("click", function() {
      if (currentPageNum > 1) {
        currentPageNum--;
        $("pageInput").value = currentPageNum;
        renderPage(currentPageNum);
      }
    });

    $("nextPageBtn").addEventListener("click", function() {
      if (currentPageNum < totalPages) {
        currentPageNum++;
        $("pageInput").value = currentPageNum;
        renderPage(currentPageNum);
      }
    });

    $("pageInput").addEventListener("change", function(e) {
      var val = parseInt(e.target.value, 10);
      if (val >= 1 && val <= totalPages) {
        currentPageNum = val;
        renderPage(currentPageNum);
      }
    });

    $("btnClearPageRedactions").addEventListener("click", function() {
      redactions[currentPageNum] = [];
      renderRedactionOverlays();
    });

    $("btnApplyRedactions").addEventListener("click", exportRedactedPdf);

    // Canvas drawing interaction for redaction boxes
    var overlay = $("redactOverlayLayer");
    if (!overlay) return;

    overlay.addEventListener("mousedown", function(e) {
      if (e.target.classList.contains("redact-remove-btn")) return;
      var rect = overlay.getBoundingClientRect();
      startX = e.clientX - rect.left;
      startY = e.clientY - rect.top;
      isDrawingBox = true;

      currentDraftBox = document.createElement("div");
      currentDraftBox.className = "redact-box drafting";
      currentDraftBox.style.left = startX + "px";
      currentDraftBox.style.top = startY + "px";
      currentDraftBox.style.width = "0px";
      currentDraftBox.style.height = "0px";
      overlay.appendChild(currentDraftBox);
    });

    window.addEventListener("mousemove", function(e) {
      if (!isDrawingBox || !currentDraftBox) return;
      var rect = overlay.getBoundingClientRect();
      var currentX = e.clientX - rect.left;
      var currentY = e.clientY - rect.top;

      var x = Math.min(startX, currentX);
      var y = Math.min(startY, currentY);
      var w = Math.abs(currentX - startX);
      var h = Math.abs(currentY - startY);

      currentDraftBox.style.left = x + "px";
      currentDraftBox.style.top = y + "px";
      currentDraftBox.style.width = w + "px";
      currentDraftBox.style.height = h + "px";
    });

    window.addEventListener("mouseup", function(e) {
      if (!isDrawingBox) return;
      isDrawingBox = false;

      if (currentDraftBox) {
        var w = parseFloat(currentDraftBox.style.width);
        var h = parseFloat(currentDraftBox.style.height);
        var x = parseFloat(currentDraftBox.style.left);
        var y = parseFloat(currentDraftBox.style.top);
        overlay.removeChild(currentDraftBox);
        currentDraftBox = null;

        if (w > 8 && h > 8) {
          if (!redactions[currentPageNum]) redactions[currentPageNum] = [];
          redactions[currentPageNum].push({ x: x, y: y, w: w, h: h });
          renderRedactionOverlays();
        }
      }
    });
  }

  function renderRedactionOverlays() {
    var overlay = $("redactOverlayLayer");
    if (!overlay) return;
    overlay.innerHTML = "";

    var pageList = redactions[currentPageNum] || [];
    pageList.forEach(function(box, index) {
      var el = document.createElement("div");
      el.className = "redact-box";
      el.style.left = box.x + "px";
      el.style.top = box.y + "px";
      el.style.width = box.w + "px";
      el.style.height = box.h + "px";

      var removeBtn = document.createElement("button");
      removeBtn.className = "redact-remove-btn";
      removeBtn.innerHTML = "✕";
      removeBtn.title = "Remove blackout box";
      removeBtn.addEventListener("click", function(e) {
        e.stopPropagation();
        pageList.splice(index, 1);
        renderRedactionOverlays();
      });

      el.appendChild(removeBtn);
      overlay.appendChild(el);
    });

    var count = 0;
    Object.keys(redactions).forEach(function(k) { count += redactions[k].length; });
    $("redactCountLabel").textContent = count;
  }

  function exportRedactedPdf() {
    var totalBoxes = 0;
    Object.keys(redactions).forEach(function(k) { totalBoxes += redactions[k].length; });
    if (totalBoxes === 0) {
      TK.toast("Please draw at least one redaction blackout box on your document.", "error");
      return;
    }

    var btn = $("btnApplyRedactions");
    btn.disabled = true;
    btn.textContent = "Permanently Redacting...";

    window.PDFLib.PDFDocument.load(pdfBytes).then(function(doc) {
      var canvas = $("pdfPageCanvas");
      var viewW = canvas.width;
      var viewH = canvas.height;

      Object.keys(redactions).forEach(function(pageStr) {
        var pNum = parseInt(pageStr, 10);
        var page = doc.getPage(pNum - 1);
        var pageW = page.getWidth();
        var pageH = page.getHeight();

        var scaleX = pageW / viewW;
        var scaleY = pageH / viewH;

        var boxList = redactions[pageStr];
        boxList.forEach(function(box) {
          var pdfX = box.x * scaleX;
          var pdfW = box.w * scaleX;
          var pdfH = box.h * scaleY;
          var pdfY = pageH - ((box.y + box.h) * scaleY);

          page.drawRectangle({
            x: pdfX,
            y: pdfY,
            width: pdfW,
            height: pdfH,
            color: window.PDFLib.rgb(0, 0, 0),
            opacity: 1.0
          });
        });
      });

      return doc.save();
    }).then(function(redactedBytes) {
      btn.disabled = false;
      btn.textContent = "Apply Redactions & Download";

      var blob = new Blob([redactedBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = fileName.replace(/\.pdf$/i, "") + "-redacted.pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Apply Redactions & Download";
      TK.toast("Redaction failed: " + err.message, "error");
    });
  }

})();
