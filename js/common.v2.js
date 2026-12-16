(function () {
  "use strict";

  var TK = {};

  TK.$ = function (selector, context) {
    return (context || document).querySelector(selector);
  };

  TK.$$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  TK.esc = function (string) {
    return String(string == null ? "" : string).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  };

  TK.bytes = function (bytes) {
    if (bytes === 0 || !bytes) return "0 B";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
    if (bytes < 1073741824) return (bytes / 1048576).toFixed(2) + " MB";
    return (bytes / 1073741824).toFixed(2) + " GB";
  };

  TK.sanitizeFileName = function (rawName, defaultExt) {
    if (!rawName || typeof rawName !== "string") return "processed-file." + (defaultExt || "bin");
    var clean = rawName.replace(/[\/\\]/g, "_").replace(/[\x00-\x1f\x7f]/g, "").trim();
    clean = clean.replace(/^[.\-_]+/, "");
    clean = clean.replace(/[<>:"|?*]/g, "_");
    if (!clean) clean = "file";
    if (clean.length > 80) {
      var dotIndex = clean.lastIndexOf(".");
      if (dotIndex > 0) {
        var ext = clean.slice(dotIndex);
        clean = clean.slice(0, 70) + ext;
      } else {
        clean = clean.slice(0, 80);
      }
    }
    return clean;
  };

  TK.baseName = function (filename) {
    if (!filename) return "file";
    var clean = TK.sanitizeFileName(filename);
    var dot = clean.lastIndexOf(".");
    return dot > 0 ? clean.slice(0, dot) : clean;
  };

  var toastTimer;
  TK.toast = function (message, type) {
    var toast = TK.$("#toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = "toast" + (type === "error" ? " toast-error" : type === "success" ? " toast-success" : type === "warn" ? " toast-warn" : "");
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 3600);
  };

  TK.copyText = function (text, label) {
    if (!text) {
      TK.toast("Nothing to copy yet.", "warn");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        TK.toast((label || "Output") + " copied to clipboard.", "success");
      }).catch(function () {
        TK.toast("Copy failed — select text manually.", "error");
      });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        TK.toast((label || "Output") + " copied to clipboard.", "success");
      } catch (e) {
        TK.toast("Copy failed.", "error");
      }
      ta.remove();
    }
  };

  TK.save = function (fileName, blobOrDataUrl) {
    var cleanName = TK.sanitizeFileName(fileName);
    var url;
    var isBlob = blobOrDataUrl instanceof Blob;
    if (isBlob) {
      url = URL.createObjectURL(blobOrDataUrl);
    } else {
      url = blobOrDataUrl;
    }
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = cleanName;
    anchor.rel = "noopener noreferrer";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(function () {
      if (isBlob) {
        URL.revokeObjectURL(url);
      }
      anchor.remove();
    }, 2000);
    TK.setStep(3);
    TK.recordSuccess();
  };

  TK.downloadText = function (fileName, text, mime) {
    var blob = new Blob([text || ""], { type: mime || "text/plain;charset=utf-8" });
    TK.save(fileName, blob);
    TK.toast("Downloaded " + fileName, "success");
  };

  TK.setStep = function (stepNum) {
    var steps = TK.$$(".desk-stepper .desk-step");
    if (!steps.length) return;
    steps.forEach(function (el, idx) {
      var n = idx + 1;
      el.classList.remove("is-active", "is-done");
      if (n < stepNum) el.classList.add("is-done");
      else if (n === stepNum) el.classList.add("is-active");
    });
  };

  /* Universal File Upload Confirmation Card */
  TK.showUploadReceipt = function (dropElement, fileList, inputEl) {
    var files = Array.prototype.slice.call(fileList || []).filter(Boolean);
    if (!files.length) return;

    var hostDrop = dropElement && dropElement.classList && dropElement.classList.contains("drop")
      ? dropElement
      : (inputEl ? inputEl.closest(".drop") : null);

    var fileInpCheck = inputEl || (hostDrop ? hostDrop.querySelector("input[type='file']") : null);
    if (fileInpCheck && fileInpCheck.dataset && fileInpCheck.dataset.tkSkipReceipt === "1") {
      if (hostDrop) hostDrop.classList.add("has-file");
      TK.setStep(2);
      return;
    }

    var targetAnchor = hostDrop || inputEl;
    if (!targetAnchor || !targetAnchor.parentNode) return;

    // Avoid duplicating receipt if tool has its own rich multi-file list already populated AND tagged
    if (hostDrop) {
      hostDrop.classList.add("has-file");
      var strongEl = hostDrop.querySelector("strong");
      if (strongEl && !strongEl.dataset.origLabel) {
        strongEl.dataset.origLabel = strongEl.textContent;
      }
      if (strongEl) {
        strongEl.textContent = files.length === 1
          ? "✓ File Uploaded: " + files[0].name
          : "✓ " + files.length + " Files Uploaded";
      }
    }

    // Create or reuse receipt element right after dropzone
    var receiptId = "tkReceipt_" + (targetAnchor.id || "main");
    var receipt = document.getElementById(receiptId);
    if (!receipt && targetAnchor.parentNode) {
      receipt = targetAnchor.parentNode.querySelector(".tk-upload-receipt[data-for='" + receiptId + "']");
    }
    if (!receipt) {
      receipt = document.createElement("div");
      receipt.className = "tk-upload-receipt";
      receipt.setAttribute("data-for", receiptId);
      receipt.setAttribute("role", "status");
      receipt.setAttribute("aria-live", "polite");
      targetAnchor.insertAdjacentElement("afterend", receipt);
    }

    var totalBytes = files.reduce(function (s, f) { return s + (f.size || 0); }, 0);
    var first = files[0];
    var extMatch = (first.name || "").match(/\.([a-z0-9]+)$/i);
    var ext = extMatch ? extMatch[1].toUpperCase() : "FILE";
    var isPdf = ext === "PDF" || first.type === "application/pdf";
    var isImg = (first.type || "").indexOf("image/") === 0 || /^(PNG|JPE?G|WEBP|GIF|BMP|SVG|AVIF|ICO)$/i.test(ext);
    var isAudio = (first.type || "").indexOf("audio/") === 0 || /^(MP3|WAV|OGG|M4A|FLAC|AAC|WEBM)$/i.test(ext);

    var labelName = files.length === 1
      ? first.name
      : files.length + " files (" + files.slice(0, 2).map(function (f) { return f.name; }).join(", ") + (files.length > 2 ? ", +" + (files.length - 2) + " more" : "") + ")";

    receipt.innerHTML =
      '<div class="tk-receipt-thumb" aria-hidden="true">' + TK.esc(ext.slice(0, 4)) + '</div>' +
      '<div class="tk-receipt-body">' +
        '<div class="tk-receipt-top">' +
          '<span class="pill ok">✓ Uploaded &amp; Ready</span>' +
          '<span class="tk-receipt-name">' + TK.esc(labelName) + '</span>' +
        '</div>' +
        '<div class="tk-receipt-meta">' +
          '<span>Size: <b>' + TK.esc(TK.bytes(totalBytes)) + '</b></span>' +
          '<span>Type: <b>' + TK.esc(ext) + '</b></span>' +
          '<span class="tk-receipt-extra">0 Server Uploads · In Browser Memory</span>' +
        '</div>' +
      '</div>' +
      '<div class="tk-receipt-actions">' +
        '<button type="button" class="gh small tk-replace-btn">Replace File</button>' +
      '</div>';

    var replaceBtn = receipt.querySelector(".tk-replace-btn");
    var fileInp = inputEl || (hostDrop ? hostDrop.querySelector("input[type='file']") : null);
    if (replaceBtn && fileInp) {
      replaceBtn.addEventListener("click", function () {
        fileInp.click();
      });
    }

    var thumbBox = receipt.querySelector(".tk-receipt-thumb");
    var extraEl = receipt.querySelector(".tk-receipt-extra");

    // Enrich preview + metadata asynchronously
    if (isImg && files.length === 1) {
      var imgUrl = URL.createObjectURL(first);
      var img = new Image();
      img.onload = function () {
        if (extraEl) extraEl.textContent = "Dimensions: " + img.naturalWidth + " × " + img.naturalHeight + " px";
        if (thumbBox) {
          thumbBox.innerHTML = "";
          thumbBox.appendChild(img);
        }
        setTimeout(function () { try { URL.revokeObjectURL(imgUrl); } catch (e) {} }, 10000);
      };
      img.src = imgUrl;
    } else if (isPdf && files.length === 1) {
      first.arrayBuffer().then(function (buf) {
        if (window.pdfjsLib) {
          if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
          }
          window.pdfjsLib.getDocument({ data: buf.slice(0) }).promise.then(function (pdfDoc) {
            if (extraEl) extraEl.textContent = "Pages: " + pdfDoc.numPages + (pdfDoc.numPages === 1 ? " page" : " pages") + " · Ready";
            return pdfDoc.getPage(1).then(function (page) {
              var vp = page.getViewport({ scale: 0.25 });
              var cv = document.createElement("canvas");
              cv.width = Math.max(1, Math.floor(vp.width));
              cv.height = Math.max(1, Math.floor(vp.height));
              return page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise.then(function () {
                if (thumbBox) {
                  thumbBox.innerHTML = "";
                  thumbBox.appendChild(cv);
                }
              });
            });
          }).catch(function () {});
        } else if (window.PDFLib && window.PDFLib.PDFDocument) {
          window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (doc) {
            var pc = doc.getPageCount();
            if (extraEl) extraEl.textContent = "Pages: " + pc + (pc === 1 ? " page" : " pages") + " · Ready";
          }).catch(function () {});
        }
      }).catch(function () {});
    } else if (isAudio && files.length === 1) {
      var aUrl = URL.createObjectURL(first);
      var aud = document.createElement("audio");
      aud.preload = "metadata";
      aud.onloadedmetadata = function () {
        if (extraEl && isFinite(aud.duration)) {
          var mins = Math.floor(aud.duration / 60);
          var secs = Math.floor(aud.duration % 60);
          extraEl.textContent = "Duration: " + mins + ":" + (secs < 10 ? "0" : "") + secs;
        }
        try { URL.revokeObjectURL(aUrl); } catch (e) {}
      };
      aud.src = aUrl;
    }

    TK.setStep(2);
  };

  TK.dropzone = function (dropElement, onFiles, filter) {
    if (!dropElement) return;
    var input = dropElement.querySelector("input[type=file]");

    function processFileList(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (filter) {
        files = files.filter(filter);
      }
      if (!files.length) {
        TK.toast("Unsupported file type for this tool.", "error");
        return;
      }
      dropElement.dataset.tkHandled = "1";
      TK.showUploadReceipt(dropElement, files, input);
      TK.toast("Loaded " + (files.length === 1 ? files[0].name : files.length + " files") + " (" + TK.bytes(files.reduce(function (a, b) { return a + b.size; }, 0)) + ")", "success");
      onFiles(files);
    }

    if (input) {
      input.addEventListener("change", function () {
        if (input.files && input.files.length) {
          processFileList(input.files);
          input.value = "";
        }
      });
    }

    var dragCounter = 0;
    dropElement.addEventListener("dragenter", function (e) {
      e.preventDefault();
      dragCounter++;
      dropElement.classList.add("over");
    });
    dropElement.addEventListener("dragover", function (e) {
      e.preventDefault();
      dropElement.classList.add("over");
    });
    dropElement.addEventListener("dragleave", function (e) {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        dropElement.classList.remove("over");
      }
    });
    dropElement.addEventListener("drop", function (e) {
      e.preventDefault();
      dragCounter = 0;
      dropElement.classList.remove("over");
      if (e.dataTransfer && e.dataTransfer.files) {
        processFileList(e.dataTransfer.files);
      }
    });

    document.addEventListener("paste", function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") return;
      var items = e.clipboardData ? Array.prototype.slice.call(e.clipboardData.files) : [];
      if (items.length && (!filter || items.some(filter))) {
        e.preventDefault();
        processFileList(items);
      }
    });

    window.addEventListener("dragover", function (e) { e.preventDefault(); });
    window.addEventListener("drop", function (e) { e.preventDefault(); });
  };

  TK.initUploadFeedback = function () {
    // Capture changes and drops even for tools that didn't use TK.dropzone
    document.addEventListener("change", function (e) {
      var inp = e.target;
      if (!inp || inp.tagName !== "INPUT" || inp.type !== "file") return;
      if (!inp.files || !inp.files.length) return;
      var drop = inp.closest(".drop");
      if (drop && drop.dataset.tkHandled === "1") return;
      if (inp.dataset.tkSkipReceipt === "1") return;
      TK.showUploadReceipt(drop, inp.files, inp);
      TK.toast("Uploaded: " + (inp.files.length === 1 ? inp.files[0].name : inp.files.length + " files") + " (" + TK.bytes(Array.prototype.slice.call(inp.files).reduce(function (a, b) { return a + b.size; }, 0)) + ")", "success");
    }, true);

    document.addEventListener("drop", function (e) {
      var drop = e.target && e.target.closest ? e.target.closest(".drop") : null;
      if (!drop || drop.dataset.tkHandled === "1") return;
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        var inp = drop.querySelector("input[type='file']");
        if (inp && inp.dataset.tkSkipReceipt === "1") return;
        TK.showUploadReceipt(drop, e.dataTransfer.files, inp);
        TK.toast("Uploaded: " + e.dataTransfer.files[0].name + " (" + TK.bytes(e.dataTransfer.files[0].size) + ")", "success");
      }
    }, true);

    // Watch tool workspace for completed downloads / results to advance stepper to Step 3
    var main = TK.$(".tool-section");
    if (main && typeof MutationObserver !== "undefined") {
      var obs = new MutationObserver(function () {
        var dl = main.querySelector("a[download][href]:not([hidden]), .download-box:not([hidden]), #downloadSection:not([hidden]), #compressPdfDownloadSection:not([hidden])");
        if (dl && (dl.offsetParent !== null || dl.getAttribute("href"))) {
          TK.setStep(3);
        }
      });
      obs.observe(main, { attributes: true, childList: true, subtree: true, attributeFilter: ["hidden", "href", "style"] });
    }
  };

  TK.orderedList = function (ulElement, items, describeCallback, onChangeCallback) {
    function draw() {
      ulElement.innerHTML = items.map(function (item, index) {
        var d = describeCallback(item, index);
        var upDisabled = index === 0 ? " disabled" : "";
        var downDisabled = index === items.length - 1 ? " disabled" : "";
        return (
          '<li class="row row-simple">' +
          '<div class="meta">' +
          '<p class="name">' + TK.esc(d.title) + '</p>' +
          '<p class="sub">' + TK.esc(d.sub || "") + '</p>' +
          '</div>' +
          '<div class="actions">' +
          '<button type="button" class="btn ghost small" data-act="up" data-i="' + index + '"' + upDisabled + ' title="Move up">↑ Up</button>' +
          '<button type="button" class="btn ghost small" data-act="down" data-i="' + index + '"' + downDisabled + ' title="Move down">↓ Down</button>' +
          '<button type="button" class="btn danger small" data-act="rm" data-i="' + index + '" title="Remove">✕ Remove</button>' +
          '</div>' +
          '</li>'
        );
      }).join("");
      if (onChangeCallback) onChangeCallback();
    }
    ulElement.addEventListener("click", function (e) {
      var button = e.target.closest("button[data-act]");
      if (!button) return;
      var index = +button.dataset.i;
      var action = button.dataset.act;
      if (action === "rm") {
        var removed = items.splice(index, 1)[0];
        if (removed && removed.url) {
          try { URL.revokeObjectURL(removed.url); } catch (ignore) {}
        }
        if (removed && removed.bmp && typeof removed.bmp.close === "function") {
          try { removed.bmp.close(); } catch (ignore) {}
        }
      } else if (action === "up" && index > 0) {
        var tempUp = items[index];
        items[index] = items[index - 1];
        items[index - 1] = tempUp;
      } else if (action === "down" && index < items.length - 1) {
        var tempDown = items[index];
        items[index] = items[index + 1];
        items[index + 1] = tempDown;
      }
      draw();
    });
    return draw;
  };

  TK.sanitizeSvg = function (svgText) {
    if (!svgText || typeof svgText !== "string") return "";
    var parser = new DOMParser();
    var doc = parser.parseFromString(svgText, "image/svg+xml");
    if (doc.querySelector("parsererror")) {
      throw new Error("Invalid or malformed SVG document.");
    }
    ["script", "foreignobject", "iframe", "object", "embed", "link", "meta", "form", "style"].forEach(function (tag) {
      var elements = doc.querySelectorAll(tag);
      for (var i = 0; i < elements.length; i++) {
        elements[i].parentNode.removeChild(elements[i]);
      }
    });
    var allNodes = doc.querySelectorAll("*");
    for (var i = 0; i < allNodes.length; i++) {
      var node = allNodes[i];
      var attrs = Array.prototype.slice.call(node.attributes);
      for (var j = 0; j < attrs.length; j++) {
        var attrName = attrs[j].name.toLowerCase();
        var attrVal = attrs[j].value.toLowerCase().trim();
        if (attrName.indexOf("on") === 0) node.removeAttribute(attrs[j].name);
        if ((attrName === "href" || attrName === "xlink:href" || attrName === "src") &&
          (attrVal.indexOf("javascript:") === 0 || attrVal.indexOf("data:") === 0 || attrVal.indexOf("vbscript:") === 0)) {
          node.removeAttribute(attrs[j].name);
        }
      }
    }
    return new XMLSerializer().serializeToString(doc.documentElement);
  };

  TK.checkMagicBytes = async function (file, expectedType) {
    try {
      var slice = file.slice(0, 16);
      var buffer = await slice.arrayBuffer();
      var bytes = new Uint8Array(buffer);
      if (expectedType === "pdf") {
        return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
      }
      if (expectedType === "png") {
        return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
      }
      if (expectedType === "jpeg" || expectedType === "jpg") {
        return bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF;
      }
      if (expectedType === "webp") {
        return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
          bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
      }
      return true;
    } catch (e) {
      return true;
    }
  };

  TK.recordSuccess = function () {};

  TK.initTheme = function () {
    var html = document.documentElement;
    var segBtns = TK.$$("[data-theme-pick]");
    var legacyBtn = TK.$("#themeToggle");

    function applyTheme(theme) {
      var mode = theme === "dark" ? "dark" : "light";
      html.setAttribute("data-theme", mode);
      html.setAttribute("data-twg-theme", mode);
      segBtns.forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-theme-pick") === mode);
      });
      if (legacyBtn) {
        var isDark = mode === "dark";
        legacyBtn.setAttribute("aria-label", isDark ? "Switch to Desk Light mode" : "Switch to Dark mode");
      }
    }

    // Default to Ticketing Desk light theme unless user explicitly chose dark
    var saved = "light";
    try {
      var s = localStorage.getItem("toolswick_theme");
      if (s === "dark" || s === "light") saved = s;
    } catch (e) {}
    applyTheme(saved);

    segBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var next = b.getAttribute("data-theme-pick") || "light";
        applyTheme(next);
        try { localStorage.setItem("toolswick_theme", next); } catch (e) {}
      });
    });

    if (legacyBtn) {
      legacyBtn.addEventListener("click", function () {
        var current = html.getAttribute("data-theme") || "light";
        var next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        try { localStorage.setItem("toolswick_theme", next); } catch (e) {}
      });
    }
  };

  TK.initDeskShell = function () {
    var html = document.documentElement;
    var sb = TK.$("#sidebar");
    var btn = TK.$("#mobileSbBtn");
    var bd = TK.$("#sbBackdrop");

    try {
      if (localStorage.getItem("toolswick_sb_collapsed") === "1") html.classList.add("sb-collapsed");
      if (localStorage.getItem("toolswick_sb_expanded") === "1") html.classList.add("sb-expanded");
    } catch (e) {}

    function syncAria() {
      if (!btn || !sb) return;
      var w = window.innerWidth || 1280;
      var isOpen;
      if (w <= 768) isOpen = sb.classList.contains("open");
      else if (w <= 1180) isOpen = html.classList.contains("sb-expanded");
      else isOpen = !html.classList.contains("sb-collapsed");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      btn.setAttribute("aria-label", isOpen ? "Collapse navigation menu" : "Expand navigation menu");
      btn.setAttribute("title", (isOpen ? "Hide sidebar" : "Show sidebar") + " (Ctrl+B)");
    }

    function closeMobileSb() {
      if (sb) sb.classList.remove("open");
      if (bd) bd.classList.remove("open");
      syncAria();
    }

    function toggleSb() {
      if (!sb) return;
      var w = window.innerWidth || 1280;
      if (w <= 768) {
        var open = !sb.classList.contains("open");
        sb.classList.toggle("open", open);
        if (bd) bd.classList.toggle("open", open);
      } else if (w <= 1180) {
        var exp = !html.classList.contains("sb-expanded");
        html.classList.toggle("sb-expanded", exp);
        try { localStorage.setItem("toolswick_sb_expanded", exp ? "1" : "0"); } catch (e) {}
      } else {
        var col = !html.classList.contains("sb-collapsed");
        html.classList.toggle("sb-collapsed", col);
        try { localStorage.setItem("toolswick_sb_collapsed", col ? "1" : "0"); } catch (e) {}
      }
      syncAria();
    }

    if (btn && sb) {
      btn.addEventListener("click", toggleSb);
      syncAria();
      window.addEventListener("resize", syncAria);
    }
    if (bd) bd.addEventListener("click", closeMobileSb);
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobileSb();
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === "b" || e.key === "B")) {
        var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
        if (tag !== "textarea" && !(e.target && e.target.isContentEditable)) {
          e.preventDefault();
          toggleSb();
        }
      }
    });

    // Highlight active nav item
    var path = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
    var activeCat = document.body ? document.body.getAttribute("data-cat") : "";
    var navs = TK.$$(".sb .nv");
    navs.forEach(function (el) {
      var href = (el.getAttribute("href") || "").replace(/\/+$/, "") || "/";
      var navCat = el.getAttribute("data-navcat") || "";
      if (href === path || (activeCat && navCat && activeCat === navCat)) {
        el.classList.add("on");
      }
    });
  };

  TK.initGlobalFinder = function () {
    var inp = TK.$("#globalToolFinder");
    var pop = TK.$("#globalFindPop");
    if (!inp || !pop) return;

    var idx = -1;
    var lastItems = [];

    function normalize(s) {
      return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    }

    function search(q) {
      var list = window.TOOLS_INDEX || [];
      var nq = normalize(q);
      if (!nq) return [];
      var words = nq.split(" ");
      return list.filter(function (t) {
        var hay = normalize(t.t + " " + t.s + " " + t.cn + " " + t.d);
        return words.every(function (w) { return hay.indexOf(w) !== -1; });
      }).map(function (t) {
        var tl = normalize(t.t);
        var rank = tl === nq ? 0 : (tl.indexOf(nq) === 0 ? 1 : (tl.indexOf(nq) !== -1 ? 2 : 3));
        return { t: t, r: rank };
      }).sort(function (a, b) { return a.r - b.r; }).slice(0, 10).map(function (x) { return x.t; });
    }

    function renderPop() {
      var q = inp.value.trim();
      if (!q) {
        pop.classList.remove("open");
        pop.innerHTML = "";
        lastItems = [];
        return;
      }
      lastItems = search(q);
      if (!lastItems.length) {
        pop.innerHTML = '<div class="sub" style="padding:12px 14px">No tool found for "' + TK.esc(q) + '". Try "pdf", "image", "json", "loan".</div>';
      } else {
        pop.innerHTML = lastItems.map(function (t, i) {
          return (
            '<a class="find-item' + (i === idx ? ' active' : '') + '" href="/' + TK.esc(t.s) + '/">' +
              '<span class="tag">' + TK.esc(t.b || t.cn) + '</span>' +
              '<div style="min-width:0;flex:1">' +
                '<b>' + TK.esc(t.t) + '</b>' +
                '<div class="sub">' + TK.esc(t.d) + '</div>' +
              '</div>' +
              '<span class="mono sub">/' + TK.esc(t.s) + '</span>' +
            '</a>'
          );
        }).join("");
      }
      pop.classList.add("open");
    }

    inp.addEventListener("input", function () {
      idx = -1;
      renderPop();
    });
    inp.addEventListener("focus", function () {
      if (inp.value.trim()) renderPop();
    });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && lastItems.length) {
        e.preventDefault();
        idx = (idx + 1) % lastItems.length;
        renderPop();
      } else if (e.key === "ArrowUp" && lastItems.length) {
        e.preventDefault();
        idx = (idx - 1 + lastItems.length) % lastItems.length;
        renderPop();
      } else if (e.key === "Enter" && lastItems.length) {
        e.preventDefault();
        var pick = lastItems[idx >= 0 ? idx : 0];
        if (pick) window.location.href = "/" + pick.s + "/";
      } else if (e.key === "Escape") {
        pop.classList.remove("open");
        inp.blur();
      }
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".find-wrap")) {
        pop.classList.remove("open");
      }
    });

    window.addEventListener("keydown", function (e) {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
        e.preventDefault();
        inp.focus();
      }
    });
  };

  TK.calendarDate = function (value) {
    var parts = value.split("-").map(Number);
    if (parts.length !== 3 || !parts[0]) return null;
    var date = new Date(0);
    date.setUTCFullYear(parts[0], parts[1] - 1, parts[2]);
    if (date.getUTCFullYear() !== parts[0] || date.getUTCMonth() + 1 !== parts[1] || date.getUTCDate() !== parts[2]) return null;
    return date;
  };

  TK.todayCalendarDate = function () {
    var now = new Date();
    var date = new Date(0);
    date.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
    return date;
  };

  TK.addCalendarMonths = function (date, months) {
    var shifted = new Date(date);
    var day = shifted.getUTCDate();
    shifted.setUTCMonth(shifted.getUTCMonth() + months, 1);
    var month = shifted.getUTCMonth();
    shifted.setUTCDate(day);
    if (shifted.getUTCMonth() !== month) shifted.setUTCDate(0);
    return shifted;
  };

  TK.calendarDuration = function (start, end) {
    var months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
    var anchor = TK.addCalendarMonths(start, months);
    if (anchor > end) anchor = TK.addCalendarMonths(start, --months);
    return { months: months, days: Math.round((end - anchor) / 86400000) };
  };

  TK.initSearch = function () {
    var searchInput = TK.$("#toolSearch");
    var results = TK.$("#searchResults");
    if (!searchInput || !results) return;
    var resultCards = TK.$(".cards", results);
    var resultCount = TK.$("#searchResultCount");
    var noResults = TK.$("#noSearchResults");
    var filterBar = TK.$(".filter-pills-bar");
    var filterPills = TK.$$(".filter-pill", filterBar);
    var sections = TK.$$("#main .tool-category-section:not(#searchResults)");
    var seen = new Set();
    var tools = [];
    function normalize(text) {
      return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    }
    sections.forEach(function (section) {
      if (section.id === "popular-tools") return;
      TK.$$(".cards a.card[href]", section).forEach(function (card) {
        var href = card.getAttribute("href");
        if (seen.has(href)) return;
        seen.add(href);
        var title = normalize(card.querySelector("strong").textContent);
        var slug = normalize(href);
        var description = card.querySelector(":scope > span");
        tools.push({
          card: card,
          title: title,
          slug: slug,
          searchable: [title, slug, normalize(description ? description.textContent : "")].join(" ")
        });
      });
    });
    TK.activeCategory = "all";
    TK.filterTools = function () {
      var input = searchInput.value.trim();
      var searching = input.length > 0;
      var query = normalize(input);
      var matching = [];
      if (query) {
        var words = query.split(" ");
        matching = tools.filter(function (tool) {
          return words.every(function (word) { return tool.searchable.includes(word); });
        }).map(function (tool) {
          var rank = 3;
          if (tool.title === query) rank = 0;
          else if (tool.slug === query) rank = 1;
          else if (tool.title.includes(query) || words.every(function (word) { return tool.title.includes(word); })) rank = 2;
          return { card: tool.card, rank: rank };
        }).sort(function (a, b) { return a.rank - b.rank; });
      }
      sections.forEach(function (section) {
        section.hidden = searching || (TK.activeCategory !== "all" && TK.activeCategory !== section.id);
      });
      if (filterBar) filterBar.hidden = searching;
      results.hidden = matching.length === 0;
      if (noResults) noResults.hidden = !searching || matching.length > 0;
      var fragment = document.createDocumentFragment();
      matching.forEach(function (match) { fragment.appendChild(match.card.cloneNode(true)); });
      resultCards.replaceChildren(fragment);
      if (resultCount) resultCount.textContent = matching.length === 1 ? "1 result" : matching.length + " results";
    };
    searchInput.addEventListener("input", TK.filterTools);
    searchInput.addEventListener("search", TK.filterTools);
    filterPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        filterPills.forEach(function (item) {
          var selected = item === pill;
          item.classList.toggle("active", selected);
          item.setAttribute("aria-selected", String(selected));
        });
        TK.activeCategory = pill.dataset.filter;
        TK.filterTools();
      });
    });
    var initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery && !searchInput.value) searchInput.value = initialQuery;
    TK.filterTools();
  };

  TK.initHashNavigation = function () {
    function handleAnchorTarget(targetId) {
      if (!targetId) return;
      var allPill = document.querySelector('.filter-pill[data-filter="all"]');
      if (allPill && TK.filterTools) {
        var pills = document.querySelectorAll('.filter-pill');
        pills.forEach(function (p) {
          p.classList.remove('active');
          p.setAttribute('aria-selected', 'false');
        });
        allPill.classList.add('active');
        allPill.setAttribute('aria-selected', 'true');
        TK.activeCategory = "all";
        var input = document.getElementById("toolSearch");
        if (input) input.value = "";
        TK.filterTools();
      }
      var el = document.getElementById(targetId);
      if (el) {
        setTimeout(function () {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    }
    window.addEventListener("hashchange", function () {
      if (window.location.hash) {
        handleAnchorTarget(decodeURIComponent(window.location.hash.substring(1)));
      }
    });
    if (window.location.hash) {
      setTimeout(function () {
        handleAnchorTarget(decodeURIComponent(window.location.hash.substring(1)));
      }, 150);
    }
  };

  TK.initConverterCopy = function () {
    var pairs = [
      { b: 'lenCopy', r: 'lenResult' },
      { b: 'wtCopy', r: 'wtResult' },
      { b: 'tempCopy', r: 'tempResult' },
      { b: 'areaCopy', r: 'areaResult' },
      { b: 'volCopy', r: 'volResult' },
      { b: 'dataCopy', r: 'dataResult' },
      { b: 'timeCopy', r: 'timeResult' },
      { b: 'pressCopy', r: 'pressResult' }
    ];
    pairs.forEach(function (p) {
      var btn = document.getElementById(p.b);
      if (btn) {
        btn.addEventListener('click', function () {
          var res = document.getElementById(p.r);
          var val = res ? res.textContent.trim() : '';
          if (val && val !== '--') {
            TK.copyText(val, "Converted result");
          }
        });
      }
    });
  };

  TK.initAnalytics = function () {
    var toolSection = TK.$(".tool-section");
    var slug = (window.location.pathname || "/").replace(/^\/|\/$/g, "") || "home";
    function fire(name, params) {
      try {
        if (typeof window.gtag === "function") {
          window.gtag("event", name, params || {});
        }
      } catch (ignore) {}
    }
    if (toolSection) {
      var usedFired = false;
      function markUsed(e) {
        if (usedFired) return;
        if (e && e.isTrusted === false) return;
        usedFired = true;
        fire("tool_used", { tool: slug });
      }
      ["click", "input", "change"].forEach(function (evt) {
        toolSection.addEventListener(evt, markUsed);
      });
    }
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[download]") : null;
      if (!a) return;
      var name = a.getAttribute("download") || a.getAttribute("href") || "";
      var m = name.match(/\.([A-Za-z0-9]{1,5})(?:[?#]|$)/);
      var params = { tool: slug };
      if (m) params.file_type = m[1].toLowerCase();
      fire("file_downloaded", params);
    }, true);
  };

  TK.initUniversalWorkbench = function () {
    var toolSec = TK.$(".tool-section");
    if (!toolSec) return;
    var slug = (window.location.pathname || "/").replace(/^\/|\/$/g, "") || "tool";
    var workspace = TK.$(".tool-workspace", toolSec) || TK.$(".card", toolSec) || TK.$(".card-box", toolSec) || toolSec;

    // Helper: table CSV export
    function exportTableCsv(tbl, fileName) {
      var lines = [];
      TK.$$("tr", tbl).forEach(function (tr) {
        var row = [];
        TK.$$("th,td", tr).forEach(function (cell) {
          var v = (cell.textContent || "").replace(/\s+/g, " ").trim().replace(/"/g, '""');
          row.push('"' + v + '"');
        });
        if (row.length) lines.push(row.join(","));
      });
      if (!lines.length) {
        TK.toast("No rows available to export.", "warn");
        return;
      }
      TK.downloadText(fileName, lines.join("\n"), "text/csv;charset=utf-8");
    }

    // 1. Unit Converters (all 13 converters have [id$="AllTable"] + [id$="Val"])
    var allTable = TK.$('[id$="AllTable"]', toolSec);
    if (allTable) {
      var prefix = allTable.id.replace(/AllTable$/, "");
      var valInp = document.getElementById(prefix + "Val") || TK.$('input[type="number"]', toolSec);
      var resEl = document.getElementById(prefix + "Result");
      var unitBar = document.createElement("div");
      unitBar.className = "tk-unit-bar";

      var chipsHtml = [1, 10, 50, 100, 500, 1000].map(function (n) {
        return '<button type="button" class="chip" data-uv="' + n + '">' + n + "</button>";
      }).join("");

      unitBar.innerHTML =
        '<div class="tk-unit-chips">' +
          '<span style="font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin-right:4px">Quick Value</span>' +
          chipsHtml +
        "</div>" +
        '<div class="tk-unit-chips">' +
          '<span style="font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin-right:4px">Precision</span>' +
          '<button type="button" class="chip on" data-prec="auto">Auto</button>' +
          '<button type="button" class="chip" data-prec="2">2 dp</button>' +
          '<button type="button" class="chip" data-prec="4">4 dp</button>' +
          '<button type="button" class="chip" data-prec="6">6 dp</button>' +
          '<button type="button" class="btn ghost small" id="tkUnitCsvBtn" style="margin-left:4px">Export CSV</button>' +
        "</div>";

      var tableHost = allTable.closest(".card-box") || allTable.parentElement;
      if (tableHost && tableHost.parentElement) {
        tableHost.parentElement.insertBefore(unitBar, tableHost);
      }

      var curPrec = "auto";
      var applyingPrec = false;

      function formatNumericStr(raw, dp) {
        var str = (raw || "").trim();
        var m = str.match(/^(-?[\d,]+(?:\.\d+)?(?:e[+-]?\d+)?)(.*)$/i);
        if (!m) return str;
        var num = Number(m[1].replace(/,/g, ""));
        if (!Number.isFinite(num)) return str;
        var suffix = m[2] || "";
        return num.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }) + suffix;
      }

      function applyPrecision() {
        if (applyingPrec) return;
        applyingPrec = true;
        try {
          if (curPrec === "auto") {
            if (resEl && resEl.dataset.raw) resEl.textContent = resEl.dataset.raw;
            TK.$$("td", allTable).forEach(function (td) {
              if (td.dataset.raw) td.textContent = td.dataset.raw;
            });
          } else {
            var dp = parseInt(curPrec, 10);
            if (resEl) {
              if (!resEl.dataset.raw) resEl.dataset.raw = resEl.textContent;
              if (resEl.dataset.raw && resEl.dataset.raw !== "--") {
                resEl.textContent = formatNumericStr(resEl.dataset.raw, dp);
              }
            }
            var trs = TK.$$("tr", allTable);
            trs.forEach(function (tr) {
              var tds = TK.$$("td", tr);
              if (tds.length >= 2) {
                var valTd = tds[tds.length - 1];
                if (!valTd.dataset.raw) valTd.dataset.raw = valTd.textContent;
                valTd.textContent = formatNumericStr(valTd.dataset.raw, dp);
              }
            });
          }
        } finally {
          applyingPrec = false;
        }
      }

      if (typeof MutationObserver === "function") {
        var obs = new MutationObserver(function () {
          if (applyingPrec) return;
          if (resEl) delete resEl.dataset.raw;
          TK.$$("td", allTable).forEach(function (td) { delete td.dataset.raw; });
          if (curPrec !== "auto") setTimeout(applyPrecision, 0);
        });
        if (resEl) obs.observe(resEl, { childList: true, characterData: true, subtree: true });
        obs.observe(allTable, { childList: true, subtree: true });
      }

      unitBar.addEventListener("click", function (e) {
        var uChip = e.target.closest(".chip[data-uv]");
        if (uChip && valInp) {
          TK.$$("[data-uv]", unitBar).forEach(function (c) { c.classList.toggle("on", c === uChip); });
          valInp.value = uChip.dataset.uv;
          valInp.dispatchEvent(new Event("input", { bubbles: true }));
          valInp.dispatchEvent(new Event("change", { bubbles: true }));
          TK.setStep(3);
          return;
        }
        var pChip = e.target.closest(".chip[data-prec]");
        if (pChip) {
          curPrec = pChip.dataset.prec;
          TK.$$("[data-prec]", unitBar).forEach(function (c) { c.classList.toggle("on", c === pChip); });
          if (curPrec === "auto" && valInp) {
            valInp.dispatchEvent(new Event("input", { bubbles: true }));
          } else {
            applyPrecision();
          }
          return;
        }
        if (e.target.closest("#tkUnitCsvBtn")) {
          var tbl = allTable.tagName === "TABLE" ? allTable : TK.$("table", allTable) || allTable.closest("table");
          if (tbl) exportTableCsv(tbl, slug + "-conversions.csv");
        }
      });

      var clickTbl = allTable.tagName === "TABLE" ? allTable : allTable.closest("table");
      if (clickTbl) {
        clickTbl.classList.add("tk-click-table");
        clickTbl.title = "Click any row to copy converted value";
        clickTbl.addEventListener("click", function (e) {
          var tr = e.target.closest("tr");
          if (!tr || e.target.closest("th")) return;
          var txt = Array.prototype.map.call(tr.children, function (td) {
            return (td.textContent || "").trim();
          }).filter(Boolean).join(" = ");
          if (txt) TK.copyText(txt, "Row value");
        });
      }
      return;
    }

    // 2. Text / Code / Data / Markup Workbench (only when >=1 textarea exists and no dropzone/file workbench already owns it)
    var textareas = TK.$$("textarea", toolSec);
    if (textareas.length > 0 && !TK.$("[data-tk-no-wb]", toolSec) && !TK.$(".tk-wb", toolSec) && !TK.$(".dz", toolSec) && !TK.$(".dropzone", toolSec)) {
      var editableTas = textareas.filter(function (t) { return !t.readOnly && !t.disabled; });
      var readonlyTas = textareas.filter(function (t) { return t.readOnly; });
      var primaryIn = editableTas[0] || textareas[0];
      var primaryOut = readonlyTas[0] || (textareas.length > 1 ? textareas[textareas.length - 1] : primaryIn);

      var btnsText = TK.$$("button, label.btn", toolSec).map(function (b) {
        return ((b.textContent || "") + " " + (b.id || "")).toLowerCase();
      }).join(" | ");
      var hasUpload = !!TK.$('input[type="file"]', toolSec);
      var hasDownload = /download|export|save/.test(btnsText);
      var hasCopy = /copy/.test(btnsText);
      var hasClear = /clear|reset/.test(btnsText);

      var extMap = {
        "json-formatter": "json", "json-to-typescript": "ts", "json-tree-viewer": "json",
        "csv-json": "json", "tsv-csv": "csv", "xml-formatter": "xml",
        "html-formatter": "html", "html-encoder": "html", "html-text-converter": "txt",
        "css-formatter": "css", "sql-formatter": "sql", "sitemap-generator": "xml",
        "robots-generator": "txt", "markdown-editor": "md", "pdf-to-text": "txt"
      };
      var dlExt = extMap[slug] || "txt";

      var wb = document.createElement("div");
      wb.className = "tk-wb";
      wb.innerHTML =
        '<div class="tk-wb-stats">' +
          '<span class="tk-wb-stat">Chars: <b id="tkWbChars">0</b></span>' +
          '<span class="tk-wb-stat">Words: <b id="tkWbWords">0</b></span>' +
          '<span class="tk-wb-stat">Lines: <b id="tkWbLines">0</b></span>' +
          '<span class="tk-wb-stat">Size: <b id="tkWbBytes">0 B</b></span>' +
        "</div>" +
        '<div class="tk-wb-actions">' +
          (!hasUpload ? '<button type="button" class="btn ghost small" id="tkWbUploadBtn">Upload File</button>' : "") +
          (!hasCopy ? '<button type="button" class="btn ghost small" id="tkWbCopyBtn">Copy Output</button>' : "") +
          (!hasDownload ? '<button type="button" class="btn ghost small" id="tkWbDlBtn">Download .' + dlExt + "</button>" : "") +
          (!hasClear ? '<button type="button" class="btn ghost small" id="tkWbClearBtn">Clear</button>' : "") +
        "</div>";

      if (workspace) {
        if (workspace.parentElement === toolSec) workspace.appendChild(wb);
        else toolSec.appendChild(wb);
      }

      var statsTarget = primaryOut || primaryIn;
      function updateStats() {
        var el = (primaryOut && primaryOut.value && primaryOut.value.length > 0) ? primaryOut : primaryIn;
        var val = el ? (el.value || "") : "";
        var ch = val.length;
        var wd = val.trim() ? val.trim().split(/\s+/).length : 0;
        var ln = val ? val.split(/\r\n|\r|\n/).length : 0;
        var bytes = 0;
        try { bytes = new Blob([val]).size; } catch (ignore) { bytes = val.length; }
        var cEl = document.getElementById("tkWbChars");
        var wEl = document.getElementById("tkWbWords");
        var lEl = document.getElementById("tkWbLines");
        var bEl = document.getElementById("tkWbBytes");
        if (cEl) cEl.textContent = ch.toLocaleString();
        if (wEl) wEl.textContent = wd.toLocaleString();
        if (lEl) lEl.textContent = ln.toLocaleString();
        if (bEl) bEl.textContent = TK.bytes(bytes);
      }

      textareas.forEach(function (t) {
        t.addEventListener("input", updateStats);
        t.addEventListener("change", updateStats);
      });
      toolSec.addEventListener("click", function () { setTimeout(updateStats, 40); });
      updateStats();

      var hiddenFile = null;
      wb.addEventListener("click", function (e) {
        if (e.target.closest("#tkWbUploadBtn")) {
          if (!hiddenFile) {
            hiddenFile = document.createElement("input");
            hiddenFile.type = "file";
            hiddenFile.accept = ".txt,.json,.csv,.tsv,.xml,.html,.css,.sql,.md,.log,.js,.ts,.yaml,.yml";
            hiddenFile.style.display = "none";
            wb.appendChild(hiddenFile);
            hiddenFile.addEventListener("change", function () {
              var f = hiddenFile.files && hiddenFile.files[0];
              if (!f) return;
              if (f.size > 5 * 1024 * 1024) {
                TK.toast("Text file exceeds 5MB limit.", "error");
                return;
              }
              var reader = new FileReader();
              reader.onload = function (ev) {
                primaryIn.value = ev.target.result || "";
                primaryIn.dispatchEvent(new Event("input", { bubbles: true }));
                primaryIn.dispatchEvent(new Event("change", { bubbles: true }));
                updateStats();
                TK.toast("Loaded " + f.name, "success");
              };
              reader.readAsText(f);
            });
          }
          hiddenFile.click();
        } else if (e.target.closest("#tkWbCopyBtn")) {
          var outVal = (primaryOut && primaryOut.value) ? primaryOut.value : (primaryIn ? primaryIn.value : "");
          TK.copyText(outVal, "Output");
        } else if (e.target.closest("#tkWbDlBtn")) {
          var dlVal = (primaryOut && primaryOut.value) ? primaryOut.value : (primaryIn ? primaryIn.value : "");
          if (!dlVal) { TK.toast("Nothing to download yet.", "warn"); return; }
          TK.downloadText(slug + "-output." + dlExt, dlVal);
        } else if (e.target.closest("#tkWbClearBtn")) {
          textareas.forEach(function (t) {
            if (!t.readOnly) {
              t.value = "";
              t.dispatchEvent(new Event("input", { bubbles: true }));
            } else {
              t.value = "";
            }
          });
          updateStats();
        }
      });
    }

    // 3. Calculator / Summary Export & Print Bar (when numeric/result/table output is present, non-canvas/upload tools)
    var curMeta = Array.isArray(window.TOOLS_INDEX) ? window.TOOLS_INDEX.find(function (t) { return t.s === slug; }) : null;
    var isCalcCat = curMeta && curMeta.c === "calculators" && slug !== "scientific-calculator";
    var hasCalcDisplay = isCalcCat || TK.$(".stats, .stat, .result, .calc-result, .result-card, .tablewrap, table, [id$='Out'], [id$='Result'], [id$='Display']", toolSec);
    var isCanvasOrMediaTool = !!TK.$(".drop, .dz, .dropzone, canvas, audio, input[type='file']", toolSec);
    if (hasCalcDisplay && !isCanvasOrMediaTool && !TK.$(".tk-calc-actions", toolSec) && !TK.$(".tk-wb", toolSec)) {
      var actBar = document.createElement("div");
      actBar.className = "tk-calc-actions";
      actBar.innerHTML =
        '<button type="button" class="btn ghost small" id="tkCalcCopyBtn">Copy Summary</button>' +
        '<button type="button" class="btn ghost small" id="tkCalcCsvBtn" hidden>Export Table CSV</button>' +
        '<button type="button" class="btn ghost small" id="tkCalcPrintBtn">Print / Save PDF</button>';

      if (workspace) {
        if (workspace.parentElement === toolSec) workspace.appendChild(actBar);
        else toolSec.appendChild(actBar);
      }

      function syncCalcCsvBtn() {
        var csvBtn = document.getElementById("tkCalcCsvBtn");
        if (!csvBtn) return;
        var tbl = TK.$("table tbody tr", toolSec) ? TK.$("table", toolSec) : null;
        csvBtn.hidden = !tbl;
      }
      setTimeout(syncCalcCsvBtn, 60);
      toolSec.addEventListener("input", function () { setTimeout(syncCalcCsvBtn, 30); });
      toolSec.addEventListener("change", function () { setTimeout(syncCalcCsvBtn, 30); });
      toolSec.addEventListener("click", function () { setTimeout(syncCalcCsvBtn, 30); });

      actBar.addEventListener("click", function (e) {
        if (e.target.closest("#tkCalcCopyBtn")) {
          var lines = [];
          TK.$$(".stat, .stats > div, .result-card, .kpi-box", toolSec).forEach(function (box) {
            var t = (box.textContent || "").replace(/\s+/g, " ").trim();
            if (t && t.length < 180) lines.push(t);
          });
          if (!lines.length) {
            var cards = TK.$$(".card-box", toolSec);
            var outCard = cards.length >= 2 ? cards[cards.length - 1] : null;
            if (outCard) {
              var ct = (outCard.innerText || outCard.textContent || "").split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
              lines = ct.slice(0, 12);
            }
          }
          if (!lines.length) {
            var big = TK.$(".big, [id$='Result'], [id$='Display'], [id$='Out']", toolSec);
            if (big) lines.push((big.textContent || "").replace(/\s+/g, " ").trim());
          }
          TK.copyText(lines.join("\n"), "Summary");
        } else if (e.target.closest("#tkCalcCsvBtn")) {
          var tbl = TK.$("table", toolSec);
          if (tbl) exportTableCsv(tbl, slug + "-table.csv");
        } else if (e.target.closest("#tkCalcPrintBtn")) {
          window.print();
        }
      });
    }

    // 4. Workflow Stepper Progression
    toolSec.addEventListener("input", function () { TK.setStep(2); });
    toolSec.addEventListener("change", function () { TK.setStep(2); });
    toolSec.addEventListener("click", function (e) {
      if (e.target.closest(".btn.primary, [id*='Gen'], [id*='Calc'], [id*='Fmt'], [id*='Convert'], [id*='Run']")) {
        TK.setStep(3);
      }
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    TK.initTheme();
    TK.initDeskShell();
    TK.initGlobalFinder();
    TK.initUploadFeedback();
    TK.initUniversalWorkbench();
    TK.initConverterCopy();
    TK.initSearch();
    TK.initHashNavigation();
    TK.initAnalytics();
  });

  window.TK = TK;
})();
