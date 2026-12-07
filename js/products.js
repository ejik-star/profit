// Справочник КБЖУ: поиск, группы, сортировка по столбцам, свои продукты и тарелка дня
(function () {
  var body = document.getElementById('prod-body');
  if (!body || typeof PRODUCTS === 'undefined') return;
  var $ = function (id) { return document.getElementById(id); };
  var search = $('prod-search'), chips = $('prod-groups'), count = $('prod-count'), empty = $('prod-empty');
  var esc = Profit.esc, norm = Profit.norm, num = Profit.num;
  var MINE_GROUP = 'Мои продукты';
  var byId = {};

  function round1(n) { return Math.round(n * 10) / 10; }
  function parseNum(raw) {
    var t = String(raw == null ? '' : raw).trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function atwater(p, f, c) { return Math.round(4 * p + 9 * f + 4 * c); }
  function kcalFar(kcal, calc) { return Math.abs(kcal - calc) > Math.max(40, calc * 0.15); }

  function sane(p) {
    if (!p || typeof p.id !== 'string' || p.id.indexOf('mine-') !== 0) return false;
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 80) return false;
    if (typeof p.group !== 'string' || !p.group.trim()) return false;
    var nums = [p.kcal, p.p, p.f, p.c];
    for (var i = 0; i < nums.length; i++) {
      if (typeof nums[i] !== 'number' || !isFinite(nums[i]) || nums[i] < 0) return false;
    }
    if (p.p + p.f + p.c > 100.05) return false;
    return true;
  }

  var mine = Profit.get('profit-foods', []);
  if (!Array.isArray(mine)) mine = [];
  mine = mine.filter(sane);

  function foods() {
    return PRODUCTS.concat(mine.map(function (p) {
      return { id: p.id, name: p.name, group: p.group, kcal: p.kcal, p: p.p, f: p.f, c: p.c, mine: true };
    }));
  }
  function reindex() {
    byId = {};
    foods().forEach(function (p) { byId[p.id] = p; });
  }
  function saveMine() { Profit.set('profit-foods', mine); }

  function baseGroups() {
    var groups = [];
    PRODUCTS.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });
    if (groups.indexOf(MINE_GROUP) < 0) groups.push(MINE_GROUP);
    return groups;
  }
  function fillGroupSelect(selected) {
    var sel = $('mine-group');
    if (!sel) return;
    sel.innerHTML = baseGroups().map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
    }).join('');
    if (selected) sel.value = selected;
  }

  function buildChips() {
    var current = chips.querySelector('input:checked');
    var cur = current ? current.value : '';
    var list = foods();
    var groups = [];
    list.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });
    var html = '<label class="chip"><input type="radio" name="prod-group" value="" checked><span>Все <i>' + list.length + '</i></span></label>';
    groups.forEach(function (g) {
      var n = list.filter(function (p) { return p.group === g; }).length;
      html += '<label class="chip"><input type="radio" name="prod-group" value="' + esc(g) + '"><span>' + esc(g) + ' <i>' + n + '</i></span></label>';
    });
    chips.innerHTML = html;
    var inputs = chips.querySelectorAll('input');
    var found = false;
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].value === cur) { inputs[i].checked = true; found = true; }
    }
    if (!found && inputs[0]) inputs[0].checked = true;
  }

  reindex();
  fillGroupSelect();
  buildChips();

  var sort = { key: '', dir: 1 };
  var plate = Profit.get('profit-plate', []);
  if (!Array.isArray(plate)) plate = [];
  plate = plate.filter(function (x) { return x && byId[x.id]; });

  function inPlate(id) {
    for (var i = 0; i < plate.length; i++) if (plate[i].id === id) return i;
    return -1;
  }

  function render() {
    var list = foods();
    var q = norm(search.value.trim());
    var c = chips.querySelector('input:checked');
    var g = c ? c.value : '';
    var rows = list.filter(function (p) {
      return (!g || p.group === g) && (!q || norm(p.name).indexOf(q) >= 0);
    });
    if (sort.key) {
      rows = rows.slice().sort(function (a, b) {
        if (sort.key === 'name') return a.name.localeCompare(b.name, 'ru') * sort.dir;
        return (a[sort.key] - b[sort.key]) * sort.dir;
      });
    }
    body.innerHTML = rows.map(function (p) {
      var added = inPlate(p.id) >= 0;
      var tag = p.mine ? ' <span class="mine-tag">мой</span>' : '';
      var ops = p.mine
        ? '<span class="mine-ops"><button type="button" data-edit-food="' + esc(p.id) + '">изменить</button><button type="button" data-del-food="' + esc(p.id) + '">удалить</button></span>'
        : '';
      var title = p.mine ? 'Свой продукт, только в этом браузере' : 'FDC ID ' + p.id;
      return '<tr' + (p.mine ? ' class="mine"' : '') + '><td><span title="' + esc(title) + '">' + esc(p.name) + '</span>' + tag + '<br><span class="kc">' + esc(p.group) + '</span>' + ops + '</td>' +
        '<td class="num">' + p.kcal + '</td><td class="num">' + num(p.p) + '</td>' +
        '<td class="num">' + num(p.f) + '</td><td class="num">' + num(p.c) + '</td>' +
        '<td><button type="button" class="add-btn' + (added ? ' added' : '') + '" data-id="' + esc(p.id) + '" aria-label="Положить в тарелку: ' + esc(p.name) + '">' + (added ? '✓' : '+') + '</button></td></tr>';
    }).join('');
    count.textContent = 'Показано ' + rows.length + ' из ' + list.length;
    empty.classList.toggle('show', rows.length === 0);
  }

  var ths = document.querySelectorAll('th.sortable');
  for (var i = 0; i < ths.length; i++) {
    ths[i].querySelector('button').addEventListener('click', function () {
      var th = this.parentNode, key = th.getAttribute('data-key');
      if (sort.key !== key) { sort.key = key; sort.dir = key === 'name' ? 1 : -1; }
      else if ((key === 'name' && sort.dir === 1) || (key !== 'name' && sort.dir === -1)) sort.dir = -sort.dir;
      else sort.key = '';
      for (var j = 0; j < ths.length; j++) {
        var on = ths[j].getAttribute('data-key') === sort.key;
        ths[j].setAttribute('aria-sort', on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none');
      }
      render();
    });
  }

  function totals() {
    var t = { kcal: 0, p: 0, f: 0, c: 0 };
    plate.forEach(function (x) {
      var p = byId[x.id];
      if (!p) return;
      var k = x.g / 100;
      t.kcal += p.kcal * k; t.p += p.p * k; t.f += p.f * k; t.c += p.c * k;
    });
    return t;
  }

  function renderPlate(keepFocus) {
    var list = $('plate-list');
    plate = plate.filter(function (x) { return x && byId[x.id]; });
    if (!keepFocus) {
      list.innerHTML = plate.map(function (x, i) {
        var p = byId[x.id];
        return '<li><span class="pn">' + esc(p.name) + '<small>' + p.kcal + ' ккал на 100 г</small></span>' +
          '<input type="text" inputmode="decimal" value="' + x.g + '" data-i="' + i + '" aria-label="Граммы: ' + esc(p.name) + '">' +
          '<button type="button" data-del="' + i + '" aria-label="Убрать из тарелки: ' + esc(p.name) + '">×</button></li>';
      }).join('');
    }
    $('plate-empty').style.display = plate.length ? 'none' : '';
    var t = totals();
    $('pl-kcal').textContent = Math.round(t.kcal);
    $('pl-p').textContent = num(t.p) + ' г';
    $('pl-f').textContent = num(t.f) + ' г';
    $('pl-c').textContent = num(t.c) + ' г';
    $('fab-kcal').textContent = Math.round(t.kcal);
    $('plate-fab').classList.toggle('show', plate.length > 0);
    var saved = Profit.get('profit-calc', null);
    var bar = $('pl-bar');
    if (saved && saved.res && saved.res.kcal) {
      var n = saved.res, pc = t.kcal / n.kcal * 100;
      bar.querySelector('i').style.width = Math.min(100, pc) + '%';
      bar.classList.toggle('over', pc > 100);
      $('pl-norm').textContent = Math.round(pc) + '% от твоей нормы ' + n.kcal + ' ккал. Белки ' + Math.round(t.p) + ' из ' + n.p + ' г, жиры ' + Math.round(t.f) + ' из ' + n.f + ' г, углеводы ' + Math.round(t.c) + ' из ' + n.c + ' г.';
      bar.style.display = '';
    } else {
      bar.style.display = 'none';
    }
    Profit.set('profit-plate', plate);
  }

  // ---------- свой продукт ----------
  var editing = '';
  var form = $('mine-form');
  function setErr(id, msg) {
    var el = $(id);
    if (el) el.textContent = msg || '';
    var inputId = id.replace(/-err$/, '');
    var input = $(inputId);
    if (input && input.classList) input.classList.toggle('bad', !!msg);
  }
  function clearErrs() {
    ['mine-name-err', 'mine-kcal-err', 'mine-p-err', 'mine-f-err', 'mine-c-err'].forEach(function (id) { setErr(id, ''); });
  }
  function showWarn() {
    var box = $('mine-warn');
    var p = parseNum($('mine-p').value), f = parseNum($('mine-f').value), c = parseNum($('mine-c').value), k = parseNum($('mine-kcal').value);
    if ([p, f, c, k].some(function (n) { return isNaN(n); })) { box.hidden = true; return null; }
    var calc = atwater(p, f, c);
    if (kcalFar(k, calc)) {
      box.hidden = false;
      box.textContent = 'Ккал сильно расходятся с расчётом: белки × 4 + жиры × 9 + углеводы × 4 = ' + calc + ' ккал. Можно подставить это число.';
    } else box.hidden = true;
    return calc;
  }
  function resetForm() {
    editing = '';
    form.reset();
    fillGroupSelect(MINE_GROUP);
    clearErrs();
    $('mine-warn').hidden = true;
    $('mine-save').textContent = 'Сохранить';
  }
  function openForm(open) {
    form.hidden = !open;
    $('mine-open').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) $('mine-name').focus();
  }
  $('mine-open').addEventListener('click', function () {
    if (form.hidden) openForm(true);
    else { resetForm(); openForm(false); }
  });
  $('mine-cancel').addEventListener('click', function () { resetForm(); openForm(false); });
  ['mine-kcal', 'mine-p', 'mine-f', 'mine-c'].forEach(function (id) {
    $(id).addEventListener('input', showWarn);
  });
  $('mine-calc').addEventListener('click', function () {
    var p = parseNum($('mine-p').value), f = parseNum($('mine-f').value), c = parseNum($('mine-c').value);
    if ([p, f, c].some(function (n) { return isNaN(n); })) {
      Profit.toast('Сначала впиши белки, жиры и углеводы');
      return;
    }
    $('mine-kcal').value = String(atwater(p, f, c)).replace('.', ',');
    setErr('mine-kcal-err', '');
    showWarn();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrs();
    var name = $('mine-name').value.trim().replace(/\s+/g, ' ');
    var group = $('mine-group').value;
    var kcal = parseNum($('mine-kcal').value);
    var p = parseNum($('mine-p').value);
    var f = parseNum($('mine-f').value);
    var c = parseNum($('mine-c').value);
    var bad = false;
    if (!name) { setErr('mine-name-err', 'Напиши название'); bad = true; }
    function checkNum(id, v, label) {
      if (isNaN(v)) { setErr(id, label + ': нужно число от 0'); return true; }
      return false;
    }
    if (checkNum('mine-kcal-err', kcal, 'Ккал')) bad = true;
    if (checkNum('mine-p-err', p, 'Белки')) bad = true;
    if (checkNum('mine-f-err', f, 'Жиры')) bad = true;
    if (checkNum('mine-c-err', c, 'Углеводы')) bad = true;
    if (!bad && p + f + c > 100.05) {
      setErr('mine-c-err', 'Белки, жиры и углеводы вместе не больше 100 г');
      bad = true;
    }
    if (!bad) {
      var key = norm(name);
      var clash = foods().some(function (item) {
        return norm(item.name) === key && item.id !== editing;
      });
      if (clash) { setErr('mine-name-err', 'Такой продукт уже есть'); bad = true; }
    }
    if (bad) return;
    var item = {
      id: editing || ('mine-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
      name: name,
      group: group,
      kcal: Math.round(kcal),
      p: round1(p),
      f: round1(f),
      c: round1(c)
    };
    if (editing) {
      mine = mine.map(function (x) { return x.id === item.id ? item : x; });
      Profit.toast('Продукт обновлён: ' + item.name);
    } else {
      mine.push(item);
      Profit.toast('Добавлен свой продукт: ' + item.name);
    }
    saveMine();
    reindex();
    resetForm();
    openForm(false);
    buildChips();
    render();
    renderPlate();
  });

  body.addEventListener('click', function (e) {
    var del = e.target.closest('[data-del-food]');
    if (del) {
      var id = del.getAttribute('data-del-food');
      var gone = byId[id];
      mine = mine.filter(function (x) { return x.id !== id; });
      plate = plate.filter(function (x) { return x.id !== id; });
      saveMine();
      reindex();
      if (editing === id) { resetForm(); openForm(false); }
      buildChips();
      render();
      renderPlate();
      Profit.toast(gone ? 'Удалён: ' + gone.name : 'Продукт удалён');
      return;
    }
    var ed = e.target.closest('[data-edit-food]');
    if (ed) {
      var cur = mine.filter(function (x) { return x.id === ed.getAttribute('data-edit-food'); })[0];
      if (!cur) return;
      editing = cur.id;
      openForm(true);
      $('mine-name').value = cur.name;
      fillGroupSelect(cur.group);
      $('mine-kcal').value = String(cur.kcal);
      $('mine-p').value = String(cur.p).replace('.', ',');
      $('mine-f').value = String(cur.f).replace('.', ',');
      $('mine-c').value = String(cur.c).replace('.', ',');
      clearErrs();
      showWarn();
      $('mine-save').textContent = 'Сохранить изменения';
      form.scrollIntoView({ block: 'nearest' });
      return;
    }
    var b = e.target.closest('.add-btn');
    if (!b) return;
    var addId = b.getAttribute('data-id');
    var i = inPlate(addId);
    if (i >= 0) { plate[i].g += 100; Profit.toast('Ещё 100 г: ' + byId[addId].name); }
    else { plate.push({ id: addId, g: 100 }); Profit.toast('В тарелке: ' + byId[addId].name + ', 100 г'); }
    b.classList.add('added'); b.textContent = '✓';
    renderPlate();
  });

  $('plate-list').addEventListener('input', function (e) {
    var i = e.target.getAttribute('data-i');
    if (i === null) return;
    var v = parseFloat(String(e.target.value).replace(',', '.'));
    var ok = !isNaN(v) && v >= 0 && v <= 5000;
    e.target.classList.toggle('bad', !ok);
    e.target.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (ok) { plate[+i].g = Math.round(v * 10) / 10; renderPlate(true); }
  });
  $('plate-list').addEventListener('click', function (e) {
    var d = e.target.getAttribute('data-del');
    if (d === null) return;
    plate.splice(+d, 1);
    renderPlate(); render();
  });
  $('pl-clear').addEventListener('click', function () {
    plate = []; renderPlate(); render();
    Profit.toast('Тарелка пустая');
  });
  $('pl-copy').addEventListener('click', function () {
    if (!plate.length) { Profit.toast('Тарелка пока пустая'); return; }
    var t = totals();
    var lines = plate.map(function (x) { var p = byId[x.id]; return p.name + ', ' + num(x.g, 0) + ' г: ' + Math.round(p.kcal * x.g / 100) + ' ккал'; });
    Profit.copy('Тарелка дня (PROfit):\n' + lines.join('\n') + '\nИтого: ' + Math.round(t.kcal) + ' ккал, Б ' + num(t.p) + ' г, Ж ' + num(t.f) + ' г, У ' + num(t.c) + ' г', 'Тарелка скопирована');
  });
  $('pl-print').addEventListener('click', function () {
    document.body.classList.add('print-plate');
    window.print();
    setTimeout(function () { document.body.classList.remove('print-plate'); }, 500);
  });

  search.addEventListener('input', render);
  chips.addEventListener('change', render);
  $('prod-reset').addEventListener('click', function () {
    search.value = ''; chips.querySelector('input[value=""]').checked = true; render(); search.focus();
  });
  render();
  renderPlate();
})();
