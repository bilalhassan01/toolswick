/* Toolswick Sign PDF Tool - 100% Client-Side.
   Draw, type, or upload signature, position it interactively on any PDF page, and embed with pdf-lib. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfDocLib = null;
  var pdfjsDoc = null;
  var pdfBytes = null;
  var pdfFileName = "document.pdf";
  var currentPageNum = 1;
  var totalPages = 1;
  var pageScale = 1.0;
  var signatureDataUrl = null;
  var sigPlaced = false;

  // Signature canvas state
  var drawCanvas = null;
  var drawCtx = null;
  var isDrawing = false;
  var lastX = 0, lastY = 0;
  var penColor = "#000000";
  var penWidth = 3;

  // Draggable signature overlay coordinates relative to page viewport
  var sigPos = { x: 50, y: 50, width: 160, height: 60 };
  var isDraggingSig = false;
  var isResizingSig = false;
  var dragStart = { x: 0, y: 0 };

  window.addEventListener("DOMContentLoaded", init);

  function init() {
    initSignatureCanvas();
    initDropzone();
    initControls();
    initTabs();
  }

  function initSignatureCanvas() {
    drawCanvas = $("sigDrawCanvas");
    if (!drawCanvas) return;
    drawCtx = drawCanvas.getContext("2d");
    drawCtx.lineCap = "round";
    drawCtx.lineJoin = "round";

    function getCanvasPos(e) {
      var rect = drawCanvas.getBoundingClientRect();
      var clientX = e.touches ? e.touches[0].clientX : e.clientX;
      var clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (drawCanvas.width / rect.width),
        y: (clientY - rect.top) * (drawCanvas.height / rect.height)
      };
    }

    function startDraw(e) {
      e.preventDefault();
      isDrawing = true;
      var p = getCanvasPos(e);
      lastX = p.x;
      lastY = p.y;
    }

    function moveDraw(e) {
      if (!isDrawing) return;
      e.preventDefault();
      var p = getCanvasPos(e);
      drawCtx.strokeStyle = penColor;
      drawCtx.lineWidth = penWidth;
      drawCtx.beginPath();
      drawCtx.moveTo(lastX, lastY);
      drawCtx.lineTo(p.x, p.y);
      drawCtx.stroke();
      lastX = p.x;
      lastY = p.y;
    }

    function stopDraw() {
      if (isDrawing) {
        isDrawing = false;
        updateSignatureFromCanvas();
      }
    }

    drawCanvas.addEventListener("mousedown", startDraw);
    drawCanvas.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", stopDraw);

    drawCanvas.addEventListener("touchstart", startDraw, { passive: false });
    drawCanvas.addEventListener("touchmove", moveDraw, { passive: false });
    window.addEventListener("touchend", stopDraw);

    var clearBtn = $("btnClearSig");
    if (clearBtn) {
      clearBtn.addEventListener("click", function() {
        if (!drawCtx) return;
        drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
        signatureDataUrl = null;
        updateSignatureOverlay();
      });
    }

    // Color pickers
    var colors = document.querySelectorAll(".sig-color-btn");
    colors.forEach(function(btn) {
      btn.addEventListener("click", function() {
        colors.forEach(function(b) { b.classList.remove("active"); });
        btn.classList.add("active");
        penColor = btn.dataset.color || "#000000";
      });
    });
  }

  function updateSignatureFromCanvas() {
    if (!drawCanvas) return;
    signatureDataUrl = drawCanvas.toDataURL("image/png");
    updateSignatureOverlay();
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
    pdfFileName = file.name;
    var reader = new FileReader();
    reader.onload = function(e) {
      pdfBytes = new Uint8Array(e.target.result);
      loadPdf(pdfBytes);
    };
    reader.readAsArrayBuffer(file);
  }

  function loadPdf(bytes) {
    if (!window.pdfjsLib) {
      TK.toast("PDF.js library is loading, please wait a moment.", "error");
      return;
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";

    var loadingTask = window.pdfjsLib.getDocument({ data: bytes.slice(0) });
    loadingTask.promise.then(function(doc) {
      pdfjsDoc = doc;
      totalPages = doc.numPages;
      currentPageNum = 1;

      $("toolWorkspace").style.display = "block";
      $("fileInfoBar").textContent = pdfFileName + " · " + totalPages + (totalPages === 1 ? " page" : " pages");
      $("totalPagesLabel").textContent = totalPages;
      $("pageInput").value = 1;
      $("pageInput").max = totalPages;

      renderPage(currentPageNum);
    }).catch(function(err) {
      console.error(err);
      TK.toast("Failed to read PDF. The file may be password protected or corrupted.", "error");
    });
  }

  function renderPage(pageNum) {
    if (!pdfjsDoc) return;
    pdfjsDoc.getPage(pageNum).then(function(page) {
      var container = $("pdfPageContainer");
      var canvas = $("pdfPageCanvas");
      if (!canvas || !container) return;
      var ctx = canvas.getContext("2d");

      var unscaledViewport = page.getViewport({ scale: 1 });
      var containerWidth = Math.min(container.clientWidth || 700, 750);
      pageScale = containerWidth / unscaledViewport.width;
      var viewport = page.getViewport({ scale: pageScale });

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = viewport.width + "px";
      canvas.style.height = viewport.height + "px";

      var renderContext = {
        canvasContext: ctx,
        viewport: viewport
      };

      page.render(renderContext).promise.then(function() {
        var wrapper = $("pageCanvasWrapper");
        if (wrapper) {
          wrapper.style.width = viewport.width + "px";
          wrapper.style.height = viewport.height + "px";
        }
        updateSignatureOverlay();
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

    $("btnPlaceSignature").addEventListener("click", function() {
      if (!signatureDataUrl) {
        TK.toast("Please draw, type, or upload a signature first!", "error");
        return;
      }
      sigPlaced = true;
      sigPos.x = 40;
      sigPos.y = 80;
      sigPos.width = 160;
      sigPos.height = 60;
      updateSignatureOverlay();
    });

    $("btnRemoveSignature").addEventListener("click", function() {
      sigPlaced = false;
      updateSignatureOverlay();
    });

    $("btnDownloadSigned").addEventListener("click", exportSignedPdf);

    // Draggable / Resizable overlay events
    var overlay = $("signatureOverlay");
    if (overlay) {
      overlay.addEventListener("mousedown", function(e) {
        if (e.target.id === "sigResizeHandle") return;
        isDraggingSig = true;
        dragStart.x = e.clientX - sigPos.x;
        dragStart.y = e.clientY - sigPos.y;
        e.preventDefault();
      });

      var resizeHandle = $("sigResizeHandle");
      if (resizeHandle) {
        resizeHandle.addEventListener("mousedown", function(e) {
          isResizingSig = true;
          dragStart.x = e.clientX;
          dragStart.y = e.clientY;
          dragStart.w = sigPos.width;
          dragStart.h = sigPos.height;
          e.stopPropagation();
          e.preventDefault();
        });
      }

      window.addEventListener("mousemove", function(e) {
        if (isDraggingSig) {
          sigPos.x = Math.max(0, e.clientX - dragStart.x);
          sigPos.y = Math.max(0, e.clientY - dragStart.y);
          applyOverlayPos();
        } else if (isResizingSig) {
          var dx = e.clientX - dragStart.x;
          var newW = Math.max(60, dragStart.w + dx);
          var aspect = dragStart.h / dragStart.w;
          sigPos.width = newW;
          sigPos.height = newW * aspect;
          applyOverlayPos();
        }
      });

      window.addEventListener("mouseup", function() {
        isDraggingSig = false;
        isResizingSig = false;
      });
    }
  }

  function applyOverlayPos() {
    var overlay = $("signatureOverlay");
    if (!overlay) return;
    overlay.style.left = sigPos.x + "px";
    overlay.style.top = sigPos.y + "px";
    overlay.style.width = sigPos.width + "px";
    overlay.style.height = sigPos.height + "px";
  }

  function updateSignatureOverlay() {
    var overlay = $("signatureOverlay");
    var img = $("sigOverlayImg");
    if (!overlay || !img) return;

    if (sigPlaced && signatureDataUrl) {
      overlay.style.display = "block";
      img.src = signatureDataUrl;
      applyOverlayPos();
    } else {
      overlay.style.display = "none";
    }
  }

  function initTabs() {
    var tabDraw = $("tabDraw");
    var tabType = $("tabType");
    var tabUpload = $("tabUpload");

    var viewDraw = $("viewDraw");
    var viewType = $("viewType");
    var viewUpload = $("viewUpload");

    function setTab(activeTab, activeView) {
      [tabDraw, tabType, tabUpload].forEach(function(t) { if (t) t.classList.remove("active"); });
      [viewDraw, viewType, viewUpload].forEach(function(v) { if (v) v.style.display = "none"; });
      activeTab.classList.add("active");
      activeView.style.display = "block";
    }

    if (tabDraw) tabDraw.addEventListener("click", function() { setTab(tabDraw, viewDraw); });
    if (tabType) tabType.addEventListener("click", function() { setTab(tabType, viewType); });
    if (tabUpload) tabUpload.addEventListener("click", function() { setTab(tabUpload, viewUpload); });

    // Type signature handler
    var typeInput = $("typeSigInput");
    var fontSelect = $("typeFontSelect");
    if (typeInput) {
      typeInput.addEventListener("input", renderTypedSignature);
    }
    if (fontSelect) {
      fontSelect.addEventListener("change", renderTypedSignature);
    }

    // Upload signature handler
    var uploadInput = $("uploadSigFile");
    if (uploadInput) {
      uploadInput.addEventListener("change", function(e) {
        if (e.target.files && e.target.files[0]) {
          var reader = new FileReader();
          reader.onload = function(evt) {
            signatureDataUrl = evt.target.result;
            var preview = $("uploadPreviewImg");
            if (preview) {
              preview.src = signatureDataUrl;
              preview.style.display = "block";
            }
            updateSignatureOverlay();
          };
          reader.readAsDataURL(e.target.files[0]);
        }
      });
    }
  }

  function renderTypedSignature() {
    var text = ($("typeSigInput").value || "").trim();
    if (!text) {
      signatureDataUrl = null;
      updateSignatureOverlay();
      return;
    }
    var canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 200;
    var ctx = canvas.getContext("2d");
    var fontName = $("typeFontSelect") ? $("typeFontSelect").value : "cursive";

    ctx.font = "italic 68px " + fontName + ", 'Brush Script MT', cursive";
    ctx.fillStyle = penColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 300, 100);

    signatureDataUrl = canvas.toDataURL("image/png");
    var preview = $("typePreviewImg");
    if (preview) {
      preview.src = signatureDataUrl;
      preview.style.display = "block";
    }
    updateSignatureOverlay();
  }

  function exportSignedPdf() {
    if (!pdfBytes) {
      TK.toast("No PDF loaded.", "error");
      return;
    }
    if (!sigPlaced || !signatureDataUrl) {
      TK.toast("Please place your signature on the PDF page first.", "error");
      return;
    }

    var btn = $("btnDownloadSigned");
    btn.disabled = true;
    btn.textContent = "Embedding Signature...";

    window.PDFLib.PDFDocument.load(pdfBytes).then(function(doc) {
      return doc.embedPng(signatureDataUrl).then(function(pngImage) {
        var page = doc.getPage(currentPageNum - 1);
        var pageW = page.getWidth();
        var pageH = page.getHeight();

        var canvas = $("pdfPageCanvas");
        var viewW = canvas.width;
        var viewH = canvas.height;

        // Calculate proportional coordinates
        var scaleX = pageW / viewW;
        var scaleY = pageH / viewH;

        var pdfX = sigPos.x * scaleX;
        var pdfWidth = sigPos.width * scaleX;
        var pdfHeight = sigPos.height * scaleY;
        // PDF coordinates are from bottom-left
        var pdfY = pageH - ((sigPos.y + sigPos.height) * scaleY);

        page.drawImage(pngImage, {
          x: pdfX,
          y: pdfY,
          width: pdfWidth,
          height: pdfHeight
        });

        return doc.save();
      });
    }).then(function(signedBytes) {
      btn.disabled = false;
      btn.textContent = "Download Signed PDF";

      var blob = new Blob([signedBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = pdfFileName.replace(/\.pdf$/i, "") + "-signed.pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Download Signed PDF";
      TK.toast("Error embedding signature into PDF: " + err.message, "error");
    });
  }

})();
