/**
 * Random Name Generator (Toolswick Ticketing Desk Edition)
 * Genuine multi-origin cultural pools, formatters, starting letter filter, click-to-copy, favorites & TXT/CSV export.
 */
(function () {
  const POOLS = {
    anglo: {
      label: 'English / American',
      male: ['Liam', 'Noah', 'Oliver', 'James', 'William', 'Henry', 'Benjamin', 'Lucas', 'Mason', 'Ethan', 'Logan', 'Daniel', 'Jack', 'Owen', 'Caleb', 'Nathan', 'Samuel', 'Dylan', 'Gavin', 'Connor'],
      female: ['Olivia', 'Emma', 'Charlotte', 'Amelia', 'Sophia', 'Isabella', 'Evelyn', 'Harper', 'Grace', 'Chloe', 'Nora', 'Hannah', 'Lucy', 'Claire', 'Audrey', 'Zoe', 'Alice', 'Ruby', 'Stella', 'Hazel'],
      last: ['Smith', 'Johnson', 'Williams', 'Brown', 'Miller', 'Davis', 'Wilson', 'Taylor', 'Anderson', 'Thomas', 'Moore', 'Martin', 'Clark', 'Walker', 'Hall', 'Allen', 'Wright', 'Scott', 'Green', 'Adams'],
    },
    euro: {
      label: 'European',
      male: ['Matteo', 'Lukas', 'Julian', 'Gabriel', 'Felix', 'Leon', 'Soren', 'Henrik', 'Antoine', 'Hugo', 'Sebastian', 'Marco', 'Nils', 'Theo', 'Stefan', 'Viktor', 'Tobias', 'Emil', 'Raphael', 'Kieran'],
      female: ['Sofia', 'Camille', 'Elena', 'Freya', 'Mila', 'Clara', 'Astrid', 'Annika', 'Lucie', 'Giulia', 'Klara', 'Nadia', 'Valerie', 'Linnea', 'Ingrid', 'Amelie', 'Bianca', 'Celine', 'Katrin', 'Greta'],
      last: ['Muller', 'Dubois', 'Rossi', 'Lindqvist', 'Kowalski', 'Weber', 'Moreau', 'Conti', 'Bergstrom', 'Nielsen', 'Wagner', 'Laurent', 'Bianchi', 'Jensen', 'Novak', 'Horvat', 'Keller', 'Richter', 'Vogel', 'Bakker'],
    },
    asian: {
      label: 'East & SE Asian',
      male: ['Haruto', 'Ren', 'Min-Jun', 'Seo-Jun', 'Wei', 'Hao', 'Kenji', 'Daiki', 'Joon', 'Sora', 'Kaito', 'Minh', 'Tuan', 'Yuto', 'Zhi', 'Arjun', 'Riku', 'Jin', 'Taeyang', 'Akira'],
      female: ['Yui', 'Hana', 'Ji-Woo', 'Seo-Yeon', 'Mei', 'Lin', 'Aoi', 'Sakura', 'Linh', 'Min-Seo', 'Yuna', 'Rin', 'Natsuki', 'Chun', 'Anh', 'Ha-Eun', 'Kaori', 'Mina', 'Su-Jin', 'Ayaka'],
      last: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Kim', 'Lee', 'Park', 'Choi', 'Wang', 'Li', 'Zhang', 'Chen', 'Nguyen', 'Tran', 'Lim', 'Tan', 'Wong', 'Watanabe', 'Kobayashi', 'Cho'],
    },
    south_asian: {
      label: 'South Asian & Arabic',
      male: ['Hamza', 'Zain', 'Omar', 'Tariq', 'Bilal', 'Aarav', 'Rohan', 'Vihaan', 'Yusuf', 'Rayyan', 'Ibrahim', 'Usman', 'Saad', 'Kabir', 'Karan', 'Farhan', 'Daniyal', 'Zayd', 'Imran', 'Samir'],
      female: ['Aisha', 'Zara', 'Fatima', 'Hana', 'Amina', 'Ananya', 'Diya', 'Meera', 'Sana', 'Maryam', 'Noor', 'Layla', 'Rhea', 'Hira', 'Iqra', 'Alina', 'Samira', 'Tara', 'Kavya', 'Yasmin'],
      last: ['Khan', 'Ahmed', 'Malik', 'Qureshi', 'Raza', 'Patel', 'Sharma', 'Verma', 'Kapoor', 'Nair', 'Hussain', 'Siddiqui', 'Hassan', 'Chaudhry', 'Sheikh', 'Joshi', 'Mehta', 'Rahman', 'Mansoor', 'Iyer'],
    },
    hispanic: {
      label: 'Hispanic & Latin',
      male: ['Mateo', 'Santiago', 'Diego', 'Sebastian', 'Alejandro', 'Carlos', 'Miguel', 'Javier', 'Rafael', 'Andres', 'Luis', 'Emiliano', 'Gabriel', 'Tomas', 'Fernando', 'Nicolás', 'Pablo', 'Hector', 'Dante', 'Rodrigo'],
      female: ['Valentina', 'Camila', 'Valeria', 'Lucia', 'Mariana', 'Carmen', 'Elena', 'Gabriela', 'Daniela', 'Natalia', 'Isabela', 'Sofia', 'Paula', 'Ines', 'Beatriz', 'Catalina', 'Claudia', 'Rosa', 'Jimena', 'Alicia'],
      last: ['Garcia', 'Rodriguez', 'Martinez', 'Lopez', 'Gonzalez', 'Hernandez', 'Perez', 'Sanchez', 'Ramirez', 'Torres', 'Flores', 'Rivera', 'Gomez', 'Diaz', 'Cruz', 'Morales', 'Reyes', 'Ortiz', 'Castro', 'Vargas'],
    },
    fantasy: {
      label: 'Fantasy & Character',
      male: ['Aelar', 'Kaelen', 'Theron', 'Draven', 'Lucian', 'Caelum', 'Orion', 'Soren', 'Aldric', 'Gideon', 'Bastian', 'Corvin', 'Dorian', 'Evander', 'Fenris', 'Garrick', 'Hadrian', 'Kieran', 'Malakor', 'Zephyr'],
      female: ['Lyra', 'Seraphina', 'Elara', 'Isolde', 'Morgana', 'Sylvi', 'Freya', 'Aurelia', 'Nyx', 'Rowena', 'Vesper', 'Astrid', 'Briar', 'Celeste', 'Elowen', 'Kaelith', 'Lunaria', 'Maeve', 'Talia', 'Zelda'],
      last: ['Stormborn', 'Nightshade', 'Silverwind', 'Ironwood', 'Blackthorn', 'Ravencrest', 'Starfall', 'Dawnbreaker', 'Ashvale', 'Frostborne', 'Goldleaf', 'Shadowmere', 'Sunstrider', 'Valken', 'Wildfire', 'Winterborn', 'Oakenshield', 'Moonwhisper', 'Brightwood', 'Crestfall'],
    },
  };

  function randItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function init() {
    const genBtn = document.getElementById('nameGenerateBtn');
    const copyBtn = document.getElementById('nameCopyBtn');
    const genderSel = document.getElementById('nameGenderSelect');
    const styleSel = document.getElementById('nameStyleSelect');
    const formatSel = document.getElementById('nameFormatSelect');
    const countIn = document.getElementById('nameCountInput');
    const initialIn = document.getElementById('nameInitialInput');
    const uniqueChk = document.getElementById('nameUniqueCheck');
    const listEl = document.getElementById('nameResultsList');
    const favBox = document.getElementById('nameFavBox');
    const favList = document.getElementById('nameFavList');
    const favCountEl = document.getElementById('nameFavCount');
    const copyFavBtn = document.getElementById('nameCopyFavBtn');
    const clearFavBtn = document.getElementById('nameClearFavBtn');
    const exportTxtBtn = document.getElementById('nameExportTxtBtn');
    const exportCsvBtn = document.getElementById('nameExportCsvBtn');
    const statCount = document.getElementById('nameStatCount');
    const statOrigin = document.getElementById('nameStatOrigin');
    const statFavs = document.getElementById('nameStatFavs');

    if (!genBtn || !listEl) return;

    let currentNames = [];
    let favorites = [];

    function pickPool(originKey, gender) {
      let pools;
      if (originKey === 'all' || !POOLS[originKey]) {
        pools = Object.values(POOLS);
      } else {
        pools = [POOLS[originKey]];
      }
      const p = randItem(pools);
      const firstList =
        gender === 'male'
          ? p.male
          : gender === 'female'
          ? p.female
          : p.male.concat(p.female);
      return { firstList, lastList: p.last };
    }

    function formatPerson(originKey, gender, format, letterFilter) {
      let firstList = [];
      let lastList = [];
      const keys = originKey === 'all' || !POOLS[originKey] ? Object.keys(POOLS) : [originKey];
      keys.forEach((k) => {
        const p = POOLS[k];
        const f = gender === 'male' ? p.male : gender === 'female' ? p.female : p.male.concat(p.female);
        firstList = firstList.concat(f);
        lastList = lastList.concat(p.last);
      });

      let filteredFirst = firstList;
      if (letterFilter) {
        const sub = firstList.filter((n) => n.toUpperCase().startsWith(letterFilter));
        if (sub.length) filteredFirst = sub;
      }

      const pool = pickPool(originKey, gender);
      const first = letterFilter && filteredFirst.length ? randItem(filteredFirst) : randItem(pool.firstList);
      const last = randItem(pool.lastList);

      if (format === 'first') return first;
      if (format === 'middle') {
        const letters = 'ABCDEFGHJKLMNPRSTW';
        const mid = letters[Math.floor(Math.random() * letters.length)];
        return `${first} ${mid}. ${last}`;
      }
      if (format === 'username') {
        const slug = `${first}.${last}`.toLowerCase().replace(/[^a-z0-9.]/g, '');
        const num = Math.floor(10 + Math.random() * 989);
        return `@${slug}${num}`;
      }
      return `${first} ${last}`;
    }

    function renderFavorites() {
      if (favCountEl) favCountEl.textContent = String(favorites.length);
      if (statFavs) statFavs.textContent = String(favorites.length);
      if (!favBox || !favList) return;
      favBox.style.display = favorites.length ? 'block' : 'none';
      const esc = (window.TK && TK.esc) ? TK.esc : (s) => String(s);
      favList.innerHTML = favorites
        .map(
          (n, idx) =>
            `<span class="tk-name-chip" data-name="${esc(n)}">
              <span>${esc(n)}</span>
              <button type="button" class="name-unfav-btn" data-idx="${idx}" title="Remove favorite" aria-label="Remove ${esc(n)}" style="background:none;border:none;color:var(--warn);cursor:pointer;font-size:13px;padding:0;">★</button>
            </span>`
        )
        .join('');

      favList.querySelectorAll('.tk-name-chip').forEach((chip) => {
        chip.addEventListener('click', (e) => {
          if (e.target.closest('.name-unfav-btn')) return;
          const n = chip.dataset.name;
          if (n && window.TK && TK.copyText) TK.copyText(n, n);
        });
      });

      favList.querySelectorAll('.name-unfav-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = parseInt(btn.dataset.idx, 10);
          favorites.splice(i, 1);
          renderFavorites();
          renderResults();
        });
      });
    }

    function renderResults() {
      const esc = (window.TK && TK.esc) ? TK.esc : (s) => String(s);
      listEl.innerHTML = currentNames
        .map((n) => {
          const isFav = favorites.includes(n);
          return `<span class="tk-name-chip" data-name="${esc(n)}" title="Click to copy">
            <span>${esc(n)}</span>
            <button type="button" class="name-fav-btn" data-name="${esc(n)}" aria-label="Pin ${esc(n)}" title="${isFav ? 'Unpin' : 'Pin favorite'}" style="background:none;border:none;color:${isFav ? 'var(--warn)' : 'var(--muted)'};cursor:pointer;font-size:14px;padding:0;line-height:1;">${isFav ? '★' : '☆'}</button>
          </span>`;
        })
        .join('');

      listEl.querySelectorAll('.tk-name-chip').forEach((chip) => {
        chip.addEventListener('click', (e) => {
          if (e.target.closest('.name-fav-btn')) return;
          const n = chip.dataset.name;
          if (n && window.TK && TK.copyText) TK.copyText(n, n);
        });
      });

      listEl.querySelectorAll('.name-fav-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const n = btn.dataset.name;
          if (!n) return;
          if (favorites.includes(n)) {
            favorites = favorites.filter((f) => f !== n);
          } else {
            favorites.push(n);
          }
          renderFavorites();
          renderResults();
        });
      });
    }

    function generate() {
      const gender = genderSel ? genderSel.value : 'both';
      const origin = styleSel ? styleSel.value : 'all';
      const format = formatSel ? formatSel.value : 'full';
      const count = Math.min(50, Math.max(1, parseInt(countIn && countIn.value ? countIn.value : '10', 10) || 10));
      const letterRaw = initialIn ? initialIn.value.trim().toUpperCase().replace(/[^A-Z]/g, '') : '';
      const letterFilter = letterRaw.slice(0, 1);
      const uniqueOnly = uniqueChk ? uniqueChk.checked : true;

      const out = [];
      const seen = new Set();
      let guard = 0;
      while (out.length < count && guard < count * 25) {
        guard++;
        const candidate = formatPerson(origin, gender, format, letterFilter);
        if (uniqueOnly && seen.has(candidate)) continue;
        seen.add(candidate);
        out.push(candidate);
      }

      currentNames = out;
      if (statCount) statCount.textContent = String(out.length);
      if (statOrigin) statOrigin.textContent = origin === 'all' ? 'Global' : (POOLS[origin] ? POOLS[origin].label : origin);
      renderResults();
    }

    genBtn.addEventListener('click', generate);
    [genderSel, styleSel, formatSel, uniqueChk].forEach((el) => {
      if (el) el.addEventListener('change', generate);
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (!currentNames.length) return;
        const text = currentNames.join('\n');
        if (window.TK && TK.copyText) TK.copyText(text, 'Name List');
      });
    }

    if (copyFavBtn) {
      copyFavBtn.addEventListener('click', () => {
        if (!favorites.length) return;
        if (window.TK && TK.copyText) TK.copyText(favorites.join('\n'), 'Favorites');
      });
    }

    if (clearFavBtn) {
      clearFavBtn.addEventListener('click', () => {
        favorites = [];
        renderFavorites();
        renderResults();
      });
    }

    if (exportTxtBtn) {
      exportTxtBtn.addEventListener('click', () => {
        if (!currentNames.length) return;
        downloadFile('generated-names.txt', currentNames.join('\n') + '\n', 'text/plain;charset=utf-8');
        if (window.TK && TK.toast) TK.toast('Exported TXT list', 'success');
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        if (!currentNames.length) return;
        const rows = ['#,Name', ...currentNames.map((n, i) => `${i + 1},"${n.replace(/"/g, '""')}"`)];
        downloadFile('generated-names.csv', rows.join('\n') + '\n', 'text/csv;charset=utf-8');
        if (window.TK && TK.toast) TK.toast('Exported CSV file', 'success');
      });
    }

    generate();
    renderFavorites();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
