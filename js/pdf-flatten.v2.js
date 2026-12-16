/* Toolswick Flatten PDF Tool - 100% Client-Side.
   Permanently locks fillable form fields and annotations into static document graphics. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfBytes = null;
  var fileName = "document.pdf";
  var fieldCount = 0;
  var pageCount = 0;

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
      pageCount = doc.getPageCount();
      var form = doc.getForm();
      try {
        var fields = form.getFields();
        fieldCount = fields ? fields.length : 0;
      } catch(e) {
        fieldCount = 0;
      }

      $("toolWorkspace").style.display = "block";
      $("dropZone").style.display = "none";
      $("fileInfoBar").textContent = fileName + " · " + pageCount + (pageCount === 1 ? " page" : " pages");
      $("fieldCountLabel").textContent = fieldCount;
      $("pageCountLabel").textContent = pageCount;
    }).catch(function(err) {
      console.error(err);
      TK.toast("Could not load PDF: " + err.message, "error");
    });
  }

  function initControls() {
    $("btnFlatten").addEventListener("click", processFlatten);
    $("btnReset").addEventListener("click", function() {
      pdfBytes = null;
      $("toolWorkspace").style.display = "none";
      $("dropZone").style.display = "block";
    });
  }

  function processFlatten() {
    if (!pdfBytes) {
      TK.toast("Please upload a PDF first.", "error");
      return;
    }

    var btn = $("btnFlatten");
    btn.disabled = true;
    btn.textContent = "Flattening Document...";

    window.PDFLib.PDFDocument.load(pdfBytes).then(function(doc) {
      try {
        var form = doc.getForm();
        form.flatten();
      } catch(e) {
        console.warn("No interactive form fields found to flatten, saving static document.");
      }
      if ($("flattenStripMeta") && $("flattenStripMeta").checked) {
        doc.setTitle(""); doc.setAuthor(""); doc.setSubject(""); doc.setKeywords([]); doc.setCreator(""); doc.setProducer("");
      }
      return doc.save({ useObjectStreams: true });
    }).then(function(flattenedBytes) {
      btn.disabled = false;
      btn.textContent = "Flatten & Download PDF";

      var blob = new Blob([flattenedBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = fileName.replace(/\.pdf$/i, "") + "-flattened.pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Flatten & Download PDF";
      TK.toast("Flattening failed: " + err.message, "error");
    });
  }

})();
