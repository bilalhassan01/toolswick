// Text Compare
(function () {
  var aEl = document.getElementById('tcaInput');
  var bEl = document.getElementById('tcbInput');
  var compareBtn = document.getElementById('tcCompare');
  var statsEl = document.getElementById('tcStats');
  var diffEl = document.getElementById('tcDiff');

  if (!compareBtn) return;

  function countLines(lines) {
    var counts = new Map();
    lines.forEach(function (line) {
      counts.set(line, (counts.get(line) || 0) + 1);
    });
    return counts;
  }

  function classify(lines, remaining, differentClass) {
    return lines.map(function (line) {
      var count = remaining.get(line) || 0;
      if (count) remaining.set(line, count - 1);
      return { line: line, style: count ? 'diff-common' : differentClass };
    });
  }

  compareBtn.addEventListener('click', function () {
    var linesA = aEl.value ? aEl.value.split('\n') : [];
    var linesB = bEl.value ? bEl.value.split('\n') : [];
    var resultA = classify(linesA, countLines(linesB), 'diff-a');
    var onlyB = classify(linesB, countLines(linesA), 'diff-b').filter(function (entry) {
      return entry.style === 'diff-b';
    });
    var matches = resultA.filter(function (entry) {
      return entry.style === 'diff-common';
    }).length;

    if (statsEl) {
      statsEl.innerHTML =
        '<span>Lines A: <strong>' + linesA.length + '</strong></span>' +
        '<span>Lines B: <strong>' + linesB.length + '</strong></span>' +
        '<span>Matches: <strong>' + matches + '</strong></span>' +
        '<span>Differences: <strong>' + (linesA.length - matches + onlyB.length) + '</strong></span>';
    }

    if (diffEl) {
      diffEl.innerHTML = resultA.concat(onlyB).map(function (entry) {
        return '<div class="' + entry.style + '">' + TK.esc(entry.line) + '</div>';
      }).join('') || '<p class="hint">No content to compare.</p>';
    }
  });
})();
