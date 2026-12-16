/* Toolswick TXT to PDF Tool - 100% Client-Side.
   Converts plain text or .txt files to cleanly paginated PDF documents directly in browser memory. Zero uploads. */
(function () {
  "use strict";

  var $ = function(id) { return document.getElementById(id); };
  var importedFileName = "document.txt";

  if (document.getElementById("btnSampleTxt")) {
    document.getElementById("btnSampleTxt").addEventListener("click", function () {
      var ta = document.getElementById("txtContent");
      if (!ta) return;
      ta.value = "QUARTERLY OPERATIONS SUMMARY\n=============================\n\nPrepared by: Utility Desk\nStatus: Final Review\n\n1. Key Highlights\n- 100% client-side PDF generation in browser memory.\n- Configurable typography, spacing, and page margins.\n- Zero server uploads or tracking cookies.\n\n2. Action Items\n- Verify page numbering and layout.\n- Export clean paginated PDF ready for sharing.";
      ta.dispatchEvent(new Event("input"));
    });
  }
  window.addEventListener("DOMContentLoaded", init);

  function init() {
    initDropzone();
    initControls();
  }

  function initDropzone() {
    var drop = $("dropZone");
    var fileInput = $("fileInput");
    if (!drop || !fileInput) return;

    drop.addEventListener("click", function(e) {
      if (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") fileInput.click();
    });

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
    if (!file) return;
    importedFileName = file.name;
    var reader = new FileReader();
    reader.onload = function(e) {
      $("txtContent").value = e.target.result;
      updateTextStats();
    };
    reader.readAsText(file);
  }

  function updateTextStats() {
    var text = ($("txtContent").value || "").trim();
    var words = text ? text.split(/\s+/).length : 0;
    var chars = text.length;
    var lines = text ? text.split("\n").length : 0;
    $("statWords").textContent = words.toLocaleString();
    $("statChars").textContent = chars.toLocaleString();
    $("statLines").textContent = lines.toLocaleString();
  }

  function initControls() {
    $("txtContent").addEventListener("input", updateTextStats);
    $("btnConvert").addEventListener("click", generatePdf);
    $("btnClearText").addEventListener("click", function() {
      $("txtContent").value = "";
      updateTextStats();
    });
  }

  function generatePdf() {
    var rawText = $("txtContent").value;
    if (!rawText.trim()) {
      TK.toast("Please enter or upload some text to convert.", "error");
      $("txtContent").focus();
      return;
    }

    if (!window.PDFLib) {
      TK.toast("PDF library is loading, please wait a moment.", "error");
      return;
    }

    var btn = $("btnConvert");
    btn.disabled = true;
    btn.textContent = "Generating PDF...";

    var fontChoice = $("optFont").value;
    var fontSize = parseInt($("optFontSize").value, 10) || 11;
    var lineSpacing = parseFloat($("optLineSpacing").value) || 1.4;
    var margin = parseInt($("optMargin").value, 10) || 54;
    var orientation = $("optOrientation").value;
    var addPageNumbers = $("optPageNumbers").checked;

    window.PDFLib.PDFDocument.create().then(function(doc) {
      var fontPromise;
      if (fontChoice === "Courier") {
        fontPromise = doc.embedFont(window.PDFLib.StandardFonts.Courier);
      } else if (fontChoice === "TimesRoman") {
        fontPromise = doc.embedFont(window.PDFLib.StandardFonts.TimesRoman);
      } else {
        fontPromise = doc.embedFont(window.PDFLib.StandardFonts.Helvetica);
      }

      return fontPromise.then(function(font) {
        var pageW = (orientation === "landscape") ? 792 : 612; // Letter
        var pageH = (orientation === "landscape") ? 612 : 792;

        var contentW = pageW - (margin * 2);
        var contentH = pageH - (margin * 2) - (addPageNumbers ? 20 : 0);
        var lineHeight = fontSize * lineSpacing;

        // Word-wrap logic
        var rawLines = rawText.split("\n");
        var formattedLines = [];

        rawLines.forEach(function(rLine) {
          if (!rLine) {
            formattedLines.push("");
            return;
          }
          var words = rLine.split(" ");
          var current = words[0];
          for (var i = 1; i < words.length; i++) {
            var word = words[i];
            var testLine = current + " " + word;
            var width = font.widthOfTextAtSize(testLine, fontSize);
            if (width < contentW) {
              current = testLine;
            } else {
              formattedLines.push(current);
              current = word;
            }
          }
          formattedLines.push(current);
        });

        var linesPerPage = Math.floor(contentH / lineHeight);
        var totalPagesCount = Math.ceil(formattedLines.length / linesPerPage) || 1;

        for (var pIndex = 0; pIndex < totalPagesCount; pIndex++) {
          var page = doc.addPage([pageW, pageH]);
          var startLine = pIndex * linesPerPage;
          var endLine = Math.min(startLine + linesPerPage, formattedLines.length);

          var y = pageH - margin - fontSize;

          for (var l = startLine; l < endLine; l++) {
            var lineStr = formattedLines[l];
            if (lineStr) {
              page.drawText(lineStr, {
                x: margin,
                y: y,
                size: fontSize,
                font: font,
                color: window.PDFLib.rgb(0.1, 0.1, 0.1)
              });
            }
            y -= lineHeight;
          }

          if (addPageNumbers) {
            var footerText = "Page " + (pIndex + 1) + " of " + totalPagesCount;
            var footW = font.widthOfTextAtSize(footerText, 9);
            page.drawText(footerText, {
              x: (pageW - footW) / 2,
              y: margin / 2,
              size: 9,
              font: font,
              color: window.PDFLib.rgb(0.5, 0.5, 0.5)
            });
          }
        }

        return doc.save();
      });
    }).then(function(pdfOutputBytes) {
      btn.disabled = false;
      btn.textContent = "Convert & Download PDF";

      var blob = new Blob([pdfOutputBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      var outName = importedFileName.replace(/\.txt$/i, "") + ".pdf";
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    }).catch(function(err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = "Convert & Download PDF";
      TK.toast("PDF generation failed: " + err.message, "error");
    });
  }

})();
