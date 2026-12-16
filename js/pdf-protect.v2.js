/* Toolswick Protect PDF Tool - 100% Client-Side.
   Adds password encryption and permission controls to PDF documents in browser memory. Zero uploads. */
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
    };
    reader.readAsArrayBuffer(file);
  }

  function initControls() {
    var toggleEye = $("togglePasswordEye");
    if (toggleEye) {
      toggleEye.addEventListener("click", function() {
        var pwd = $("userPassword");
        if (pwd.type === "password") {
          pwd.type = "text";
          toggleEye.textContent = "ðŸ‘ï¸ Hide";
        } else {
          pwd.type = "password";
          toggleEye.textContent = "ðŸ‘ï¸ Show";
        }
      });
    }

    if ($("userPassword")) {
      $("userPassword").addEventListener("input", function() {
        var v = this.value || "", bar = $("pwdStrengthBar");
        if (!bar) return;
        if (!v) { bar.textContent = ""; return; }
        var score = (v.length >= 8) + (v.length >= 12) + /[A-Z]/.test(v) + /[0-9]/.test(v) + /[^A-Za-z0-9]/.test(v);
        bar.textContent = score >= 4 ? "Strength: Strong ✓" : (score >= 2 ? "Strength: Fair (add uppercase/symbols)" : "Strength: Weak");
        bar.style.color = score >= 4 ? "var(--ok)" : (score >= 2 ? "var(--warn)" : "var(--bad)");
      });
    }
    if ($("genStrongPwdBtn")) {
      $("genStrongPwdBtn").addEventListener("click", function() {
        var chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
        var arr = new Uint32Array(14);
        crypto.getRandomValues(arr);
        var pw = Array.from(arr, x => chars[x % chars.length]).join("");
        $("userPassword").value = pw;
        $("userPasswordConfirm").value = pw;
        $("userPassword").type = "text";
        if ($("togglePasswordEye")) $("togglePasswordEye").textContent = "Hide";
        $("userPassword").dispatchEvent(new Event("input"));
        TK.copyText(pw, "Generated password");
      });
    }
    $("btnEncrypt").addEventListener("click", processEncryption);
    $("btnReset").addEventListener("click", function() {
      pdfBytes = null;
      $("toolWorkspace").style.display = "none";
      $("dropZone").style.display = "block";
      $("userPassword").value = "";
      $("userPasswordConfirm").value = "";
    });
  }

  function processEncryption() {
    if (!pdfBytes) {
      TK.toast("Please upload a PDF file first.", "error");
      return;
    }

    var pwd = $("userPassword").value;
    var pwdConfirm = $("userPasswordConfirm").value;

    if (!pwd) {
      TK.toast("Please enter a password to protect the document.", "error");
      $("userPassword").focus();
      return;
    }

    if (pwd !== pwdConfirm) {
      TK.toast("Passwords do not match. Please verify your password.", "error");
      $("userPasswordConfirm").focus();
      return;
    }

    if (!window.PDFEncrypt) {
      TK.toast("Encryption engine is still initializing. Please wait a moment.", "error");
      return;
    }

    var btn = $("btnEncrypt");
    btn.disabled = true;
    btn.textContent = "Securing PDF...";

    var allowPrinting = $("permPrint") ? $("permPrint").checked : true;
    var allowCopying = $("permCopy") ? $("permCopy").checked : false;
    var allowModifying = $("permModify") ? $("permModify").checked : false;

    setTimeout(function() {
      try {
        var options = {
          ownerPassword: pwd + "_owner_admin",
          allowPrinting: allowPrinting,
          allowCopying: allowCopying,
          allowModifying: allowModifying
        };

        window.PDFEncrypt.encryptPDF(pdfBytes, pwd, options).then(function(encryptedBytes) {
          btn.disabled = false;
          btn.textContent = "Protect & Download PDF";

          var blob = new Blob([encryptedBytes], { type: "application/pdf" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          var outName = fileName.replace(/\.pdf$/i, "") + "-protected.pdf";
          a.download = outName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
        }).catch(function(err) {
          console.error(err);
          btn.disabled = false;
          btn.textContent = "Protect & Download PDF";
          TK.toast("Encryption failed: " + err.message, "error");
        });
      } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.textContent = "Protect & Download PDF";
        TK.toast("Encryption error: " + err.message, "error");
      }
    }, 50);
  }

})();
