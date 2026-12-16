// JSON to TypeScript Interface Generator
(function(){
  var jsonIn = document.getElementById('tsJsonInput');
  var rootNameIn = document.getElementById('tsRootName');
  var tsOut = document.getElementById('tsOutput');
  var genBtn = document.getElementById('tsGenerate');
  var copyBtn = document.getElementById('tsCopy');
  var clearBtn = document.getElementById('tsClear');
  var errEl = document.getElementById('tsErr');

  var fieldIdentifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  function typeName(hint) {
    var name = hint.replace(/[^A-Za-z0-9_$]+(.)?/g, function (_, next) {
      return next ? next.toUpperCase() : '';
    });
    if (!name) return 'ObjectType';
    if (/^\d/.test(name)) return 'Type' + name;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  function generateInterfaces(jsonText, rootHint) {
    var data = JSON.parse(jsonText);
    var rootName = typeName(rootHint);
    var names = new Set([rootName]);
    var shapes = new Map();
    var declarations = [];

    function fieldsOf(value) {
      return Object.keys(value).map(function (key) {
        var field = fieldIdentifier.test(key) ? key : JSON.stringify(key);
        return '  ' + field + ': ' + infer(value[key], key) + ';';
      });
    }

    function declare(name, fields) {
      return ['export interface ' + name + ' {'].concat(fields, ['}']).join('\n');
    }

    function infer(value, hint) {
      if (value === null) return 'null';
      if (Array.isArray(value)) {
        if (!value.length) return 'unknown[]';
        var types = Array.from(new Set(value.map(function (item) {
          return infer(item, hint + 'Item');
        })));
        if (types.length === 1) return types[0] + '[]';
        return '(' + types.join(' | ') + ')[]';
      }
      if (typeof value !== 'object') return typeof value;

      var fields = fieldsOf(value);
      var shape = fields.slice().sort().join('\n');
      if (shapes.has(shape)) return shapes.get(shape);
      var base = typeName(hint);
      var name = base;
      var suffix = 2;
      while (names.has(name)) name = base + suffix++;
      names.add(name);
      shapes.set(shape, name);
      declarations.push(declare(name, fields));
      return name;
    }

    var root;
    if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
      root = declare(rootName, fieldsOf(data));
    } else {
      root = 'export type ' + rootName + ' = ' + infer(data, rootName) + ';';
    }
    return [root].concat(declarations).join('\n\n');
  }

  function run(){
    if(!jsonIn || !tsOut) return;
    if(errEl) errEl.textContent = '';
    var text = jsonIn.value.trim();
    if(!text){ tsOut.value = ''; return; }
    var root = (rootNameIn && rootNameIn.value.trim()) || 'RootObject';
    try {
      tsOut.value = generateInterfaces(text, root);
    } catch(e) {
      if(errEl) errEl.textContent = 'Invalid JSON: ' + e.message;
      tsOut.value = '';
    }
  }

  if(genBtn) genBtn.addEventListener('click', run);
  if(jsonIn) jsonIn.addEventListener('input', run);
  if(rootNameIn) rootNameIn.addEventListener('input', run);

  if(copyBtn) copyBtn.addEventListener('click', function(){
    if(!tsOut || !tsOut.value) return;
    navigator.clipboard.writeText(tsOut.value).then(function(){
      copyBtn.textContent = 'Copied!';
      setTimeout(function(){ copyBtn.textContent = 'Copy TypeScript'; }, 1500);
    });
  });

  if(clearBtn) clearBtn.addEventListener('click', function(){
    if(jsonIn) jsonIn.value = '';
    if(tsOut) tsOut.value = '';
    if(errEl) errEl.textContent = '';
    if(jsonIn) jsonIn.focus();
  });

  run();
})();
