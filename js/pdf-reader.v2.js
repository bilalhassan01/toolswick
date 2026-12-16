/* Toolswick PDF Reader - 100% Client-Side.
   Clean, private, high-performance in-browser PDF reader powered by PDF.js. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfBytes = null;
  var fileName = "document.pdf";
  var pdfDoc = null;
  var currentPageNum = 1;
  var totalPages = 1;
  var currentScale = 1.25;
  var currentRotation = 0;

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

    window.pdfjsLib.getDocument({ data: pdfBytes }).promise.then(function(doc) {
      pdfDoc = doc;
      totalPages = doc.numPages;
      currentPageNum = 1;
      currentRotation = 0;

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

  function renderPage(num) {
    if (!pdfDoc) return;
    pdfDoc.getPage(num).then(function(page) {
      var canvas = $("pdfViewerCanvas");
      var ctx = canvas.getContext("2d");

      var viewport = page.getViewport({ scale: currentScale, rotation: currentRotation });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = viewport.width + "px";
      canvas.style.height = viewport.height + "px";

      page.render({
        canvasContext: ctx,
        viewport: viewport
      });

      $("pageInput").value = num;
      $("zoomLabel").textContent = Math.round(currentScale * 100) + "%";
    });
  }

  function initControls() {
    $("prevPageBtn").addEventListener("click", function() {
      if (currentPageNum > 1) {
        currentPageNum--;
        renderPage(currentPageNum);
      }
    });

    $("nextPageBtn").addEventListener("click", function() {
      if (currentPageNum < totalPages) {
        currentPageNum++;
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

    $("btnZoomIn").addEventListener("click", function() {
      if (currentScale < 3.0) {
        currentScale += 0.25;
        renderPage(currentPageNum);
      }
    });

    $("btnZoomOut").addEventListener("click", function() {
      if (currentScale > 0.5) {
        currentScale -= 0.25;
        renderPage(currentPageNum);
      }
    });

    $("btnRotate").addEventListener("click", function() {
      currentRotation = (currentRotation + 90) % 360;
      renderPage(currentPageNum);
    });

    $("btnFitWidth").addEventListener("click", function() {
      if (!pdfDoc) return;
      pdfDoc.getPage(currentPageNum).then(function(page) {
        var unscaled = page.getViewport({ scale: 1, rotation: currentRotation });
        var containerW = ($("viewerContainer").clientWidth || 800) - 40;
        currentScale = containerW / unscaled.width;
        renderPage(currentPageNum);
      });
    });

    $("btnFullscreen").addEventListener("click", function() {
      var container = $("viewerContainer");
      if (!document.fullscreenElement) {
        container.requestFullscreen().catch(function(err) {
          console.warn(err);
        });
      } else {
        document.exitFullscreen();
      }
    });

    $("btnOpenAnother").addEventListener("click", function() {
      pdfBytes = null;
      $("toolWorkspace").style.display = "none";
      $("dropZone").style.display = "block";
    });
  }

})();
