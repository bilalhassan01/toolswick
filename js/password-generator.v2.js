// Strong Random Password Generator
(function () {
  var lenRange = document.getElementById('pwLength');
  var lenVal = document.getElementById('pwLengthVal');
  var cbUpper = document.getElementById('pwUpper');
  var cbLower = document.getElementById('pwLower');
  var cbNum = document.getElementById('pwNum');
  var cbSym = document.getElementById('pwSym');
  var cbAmb = document.getElementById('pwAmb');
  var out = document.getElementById('pwOutput');
  var genBtn = document.getElementById('pwGenerate');
  var copyBtn = document.getElementById('pwCopy');
  var strengthBar = document.getElementById('pwStrengthBar');
  var strengthText = document.getElementById('pwStrengthText');
  var lenChips = document.getElementById('pwLenChips');
  var batchOut = document.getElementById('pwBatchOut');
  var batch5Btn = document.getElementById('pwBatch5');
  var batch10Btn = document.getElementById('pwBatch10');
  var batchCopyBtn = document.getElementById('pwBatchCopy');
  var batchDlBtn = document.getElementById('pwBatchDl');

  var UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var LOWER = 'abcdefghijklmnopqrstuvwxyz';
  var NUMS = '0123456789';
  var SYMS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
  var AMBIGUOUS = /[l1IO0o]/g;

  function updateLengthLabel() {
    var len = lenRange ? parseInt(lenRange.value, 10) || 16 : 16;
    if (lenVal && lenRange) lenVal.textContent = len;
    if (lenChips) {
      lenChips.querySelectorAll('.chip[data-len]').forEach(function (ch) {
        ch.classList.toggle('on', parseInt(ch.dataset.len, 10) === len);
      });
    }
  }

  function getSecureRandomInt(max) {
    var array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
  }

  function buildCharset() {
    var chars = '';
    if (cbUpper && cbUpper.checked) chars += UPPER;
    if (cbLower && cbLower.checked) chars += LOWER;
    if (cbNum && cbNum.checked) chars += NUMS;
    if (cbSym && cbSym.checked) chars += SYMS;
    if (cbAmb && cbAmb.checked) chars = chars.replace(AMBIGUOUS, '');
    if (!chars) {
      chars = LOWER;
      if (cbLower) cbLower.checked = true;
    }
    return chars;
  }

  function makeOnePassword(len, chars) {
    var pw = '';
    for (var i = 0; i < len; i++) {
      pw += chars[getSecureRandomInt(chars.length)];
    }
    return pw;
  }

  function generatePassword() {
    if (!out || !lenRange) return;
    var len = parseInt(lenRange.value, 10) || 16;
    var pw = makeOnePassword(len, buildCharset());
    out.value = pw;
    calculateStrength(pw);
    if (window.TK && TK.setStep) TK.setStep(3);
  }

  function generateBatch(count) {
    if (!batchOut || !lenRange) return;
    var len = parseInt(lenRange.value, 10) || 16;
    var chars = buildCharset();
    var lines = [];
    for (var i = 0; i < count; i++) lines.push(makeOnePassword(len, chars));
    batchOut.value = lines.join('\n');
    if (window.TK && TK.toast) TK.toast('Generated ' + count + ' passwords.', 'success');
  }

  function calculateStrength(pw) {
    var score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (pw.length >= 16) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    var label = 'Weak';
    var color = '#ef4444';
    var pct = '25%';

    if (score >= 6) { label = 'Very Strong'; color = '#22c55e'; pct = '100%'; }
    else if (score >= 4) { label = 'Strong'; color = '#10b981'; pct = '75%'; }
    else if (score >= 3) { label = 'Medium'; color = '#f59e0b'; pct = '50%'; }

    if (strengthText) strengthText.textContent = label;
    if (strengthBar) {
      strengthBar.style.width = pct;
      strengthBar.style.backgroundColor = color;
    }
  }

  if (lenRange) {
    lenRange.addEventListener('input', function () {
      updateLengthLabel();
      generatePassword();
    });
  }

  if (lenChips) {
    lenChips.addEventListener('click', function (e) {
      var c = e.target.closest('.chip[data-len]');
      if (!c || !lenRange) return;
      lenRange.value = c.dataset.len;
      updateLengthLabel();
      generatePassword();
    });
  }

  [cbUpper, cbLower, cbNum, cbSym, cbAmb].forEach(function (cb) {
    if (cb) cb.addEventListener('change', generatePassword);
  });

  if (genBtn) genBtn.addEventListener('click', generatePassword);

  if (copyBtn) copyBtn.addEventListener('click', function () {
    if (!out || !out.value) return;
    if (window.TK && TK.copyText) TK.copyText(out.value, 'Password');
    else if (navigator.clipboard) navigator.clipboard.writeText(out.value);
  });

  if (batch5Btn) batch5Btn.addEventListener('click', function () { generateBatch(5); });
  if (batch10Btn) batch10Btn.addEventListener('click', function () { generateBatch(10); });
  if (batchCopyBtn) batchCopyBtn.addEventListener('click', function () {
    if (!batchOut || !batchOut.value) return;
    if (window.TK && TK.copyText) TK.copyText(batchOut.value, 'Password batch');
  });
  if (batchDlBtn) batchDlBtn.addEventListener('click', function () {
    if (!batchOut || !batchOut.value) return;
    if (window.TK && TK.downloadText) TK.downloadText('passwords.txt', batchOut.value);
  });

  updateLengthLabel();
  generatePassword();
})();
