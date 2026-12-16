/* Toolswick Unlock PDF Tool - 100% Client-Side.
   Removes passwords and security restrictions from PDF documents in browser memory. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var pdfBytes = null;
  var fileName = "document.pdf";
  var fileSize = 0;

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
    fileSize = file.size;

    var reader = new FileReader();
    reader.onload = function(e) {
      pdfBytes = new Uint8Array(e.target.result);
      $("toolWorkspace").style.display = "block";
      $("fileInfoBar").textContent = fileName + " · " + (fileSize / 1024).toFixed(1) + " KB";
      $("dropZone").style.display = "none";
      $("unlockPassword").focus();
    };
    reader.readAsArrayBuffer(file);
  }

  function initControls() {
    var toggleEye = $("togglePasswordEye");
    if (toggleEye) {
      toggleEye.addEventListener("click", function() {
        var pwd = $("unlockPassword");
        if (pwd.type === "password") {
          pwd.type = "text";
          toggleEye.textContent = "👁 Hide";
        } else {
          pwd.type = "password";
          toggleEye.textContent = "👁 Show";
        }
      });
    }

    $("btnUnlock").addEventListener("click", processUnlock);
    $("btnReset").addEventListener("click", function() {
      pdfBytes = null;
      $("toolWorkspace").style.display = "none";
      $("dropZone").style.display = "block";
      $("unlockPassword").value = "";
    });
  }

  function processUnlock() {
    if (!pdfBytes) {
      TK.toast("Please upload a PDF file first.", "error");
      return;
    }

    var pwd = $("unlockPassword").value;
    if (!pwd) {
      TK.toast("Please enter the document password.", "error");
      $("unlockPassword").focus();
      return;
    }

    if (!window.PDFLib) {
      TK.toast("PDF library is loading, please wait a moment.", "error");
      return;
    }

    var btn = $("btnUnlock");
    btn.disabled = true;
    btn.textContent = "Decrypting PDF...";

    // First verify password with PDF.js if available
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
    window.pdfjsLib.getDocument({ data: pdfBytes.slice(0), password: pwd }).promise.then(function(doc) {
      // Password is valid! Now create clean unencrypted PDF with PDFLib or PDF.js
      return window.PDFLib.PDFDocument.load(pdfBytes, { password: pwd, ignoreEncryption: false });
    }).then(function(pdfDoc) {
      return pdfDoc.save();
    }).then(function(unlockedBytes) {
      btn.disabled = false;
      btn.textContent = "Unlock & Download PDF";

      var blob = new Blob([unlockedBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = fileName.replace(/\.pdf$/i, "") + "-unlocked.pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Unlock & Download PDF";
      if (err.name === "PasswordException" || (err.message && err.message.toLowerCase().includes("password"))) {
        TK.toast("Incorrect password! Please check the password and try again.", "error");
      } else {
        TK.toast("Failed to unlock PDF: " + err.message, "error");
      }
    });
  }

})();
