// wifi-qr.js - Client-Side WiFi QR Code Generator
(function () {
  'use strict';

  function init() {
    var ssidInp = document.getElementById('wifiSsidInput');
    var passInp = document.getElementById('wifiPassInput');
    var encSel = document.getElementById('wifiEncSelect');
    var hiddenCheck = document.getElementById('wifiHiddenCheck');
    var fgInp = document.getElementById('wifiFgColor');
    var bgInp = document.getElementById('wifiBgColor');
    var ecSel = document.getElementById('wifiEcLevel');
    var generateBtn = document.getElementById('wifiGenerateBtn');
    var copyPayloadBtn = document.getElementById('wifiCopyPayloadBtn');
    var canvas = document.getElementById('wifiQrCanvas');
    var downloadPngBtn = document.getElementById('wifiDownloadPngBtn');
    var downloadSvgBtn = document.getElementById('wifiDownloadSvgBtn');
    var printBtn = document.getElementById('wifiPrintCardBtn');

    if (!ssidInp || !canvas) return;

    if (window.qrcode && qrcode.stringToBytesFuncs) {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
    }

    function escapeWifiString(str) {
      return (str || '').replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/:/g, '\\:')
        .replace(/"/g, '\\"');
    }

    function generateWifiString() {
      var ssid = escapeWifiString(ssidInp.value.trim());
      var pass = escapeWifiString(passInp ? passInp.value : '');
      var enc = encSel ? encSel.value : 'WPA';
      var isHidden = hiddenCheck && hiddenCheck.checked;
      return 'WIFI:S:' + ssid + ';T:' + enc + ';P:' + pass + ';' + (isHidden ? 'H:true;' : '') + ';';
    }

    function buildQrObject() {
      if (typeof window.qrcode !== 'function') return null;
      var text = generateWifiString();
      if (!ssidInp.value.trim()) return null;
      var ec = ecSel ? ecSel.value : 'M';
      var qr = window.qrcode(0, ec);
      qr.addData(text);
      qr.make();
      return qr;
    }

    function renderQr() {
      try {
        var qr = buildQrObject();
        if (!qr) return;
        var ctx = canvas.getContext('2d');
        var size = 360;
        var margin = 4;
        var fg = fgInp ? fgInp.value : '#000000';
        var bg = bgInp ? bgInp.value : '#ffffff';
        var count = qr.getModuleCount();
        var total = count + (margin * 2);
        var tile = size / total;

        canvas.width = size;
        canvas.height = size;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = fg;

        for (var r = 0; r < count; r++) {
          for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              ctx.fillRect((c + margin) * tile, (r + margin) * tile, tile + 0.6, tile + 0.6);
            }
          }
        }
        if (window.TK && TK.setStep) TK.setStep(3);
      } catch (e) {
        console.error('Error rendering WiFi QR', e);
      }
    }

    if (generateBtn) generateBtn.addEventListener('click', renderQr);
    [ssidInp, passInp, encSel, hiddenCheck, fgInp, bgInp, ecSel].forEach(function (el) {
      if (el) {
        el.addEventListener('input', renderQr);
        el.addEventListener('change', renderQr);
      }
    });

    if (copyPayloadBtn) {
      copyPayloadBtn.addEventListener('click', function () {
        var text = generateWifiString();
        if (window.TK && TK.copyText) TK.copyText(text, 'WiFi payload');
      });
    }

    if (downloadPngBtn) {
      downloadPngBtn.addEventListener('click', function () {
        var url = canvas.toDataURL('image/png');
        var a = document.createElement('a');
        a.href = url;
        a.download = 'wifi-qr-' + (ssidInp.value.trim() || 'network') + '.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { document.body.removeChild(a); }, 500);
      });
    }

    if (downloadSvgBtn) {
      downloadSvgBtn.addEventListener('click', function () {
        var qr = buildQrObject();
        if (!qr) return;
        var fg = fgInp ? fgInp.value : '#000000';
        var bg = bgInp ? bgInp.value : '#ffffff';
        var margin = 4;
        var count = qr.getModuleCount();
        var total = count + margin * 2;
        var rects = ['<rect width="' + total + '" height="' + total + '" fill="' + bg + '"/>'];
        for (var r = 0; r < count; r++) {
          for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              rects.push('<rect x="' + (c + margin) + '" y="' + (r + margin) + '" width="1" height="1" fill="' + fg + '"/>');
            }
          }
        }
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges">' + rects.join('') + '</svg>';
        if (window.TK && TK.downloadText) TK.downloadText('wifi-qr-' + (ssidInp.value.trim() || 'network') + '.svg', svg, 'image/svg+xml');
      });
    }

    if (printBtn) {
      printBtn.addEventListener('click', function () { window.print(); });
    }

    setTimeout(renderQr, 50);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
