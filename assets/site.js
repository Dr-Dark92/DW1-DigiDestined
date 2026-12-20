/* DW1 Native site: the interactive parts. Data comes from data/*.json, made by site/build_site.py. */
(function () {
  'use strict';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
    return el;
  };
  const norm = s => String(s || '').toLowerCase();
  const getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

  /* ------------------------------------------------ releases (read from GitHub when the page opens) */
  function size(bytes) {
    return bytes > 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }
  /* Release notes are Markdown (docs/releases/<tag>.md). Build them as elements, never as HTML, so a note can't
     inject markup: headings, bullet and numbered lists, paragraphs, **bold**, *italic*, `code` and http(s) links. */
  function inline(text) {
    const out = [], re = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      out.push(text.slice(last, m.index));
      if (m[1] != null) out.push(h('strong', {}, inline(m[1])));
      else if (m[2] != null) out.push(h('em', {}, inline(m[2])));
      else if (m[3] != null) out.push(h('code', {}, m[3]));
      else out.push(h('a', { href: m[5] }, inline(m[4])));
      last = re.lastIndex;
    }
    out.push(text.slice(last));
    return out.filter(s => s !== '');
  }
  function notesBlocks(md) {
    const blocks = [];
    let para = [], list = null;
    const flush = () => {
      if (para.length) blocks.push(h('p', {}, inline(para.join(' '))));
      para = [];
      list = null;
    };
    for (const raw of md.replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      let m;
      if (!line) { flush(); continue; }
      if ((m = line.match(/^#{1,6}\s+(.*)$/))) { flush(); blocks.push(h('h4', {}, inline(m[1]))); continue; }
      const bullet = line.match(/^[-*]\s+(.*)$/), num = line.match(/^\d+[.)]\s+(.*)$/);
      if (bullet || num) {
        if (para.length) { blocks.push(h('p', {}, inline(para.join(' ')))); para = []; }
        const tag = bullet ? 'ul' : 'ol';
        if (!list || list.tagName.toLowerCase() !== tag) { list = h(tag, {}); blocks.push(list); }
        list.append(h('li', {}, inline((bullet || num)[1])));
        continue;
      }
      if (list && /^\s{2,}/.test(raw)) { list.lastChild.append(' ', ...inline(line)); continue; }
      list = null;
      para.push(line);
    }
    flush();
    return blocks;
  }
  function releaseNotes(md, url) {
    // A short taste: up to `room` lines (a heading, paragraph or bullet each), the rest on the release page.
    const box = h('div', { class: 'release-notes prose' });
    let room = 7, cut = false;
    for (const block of notesBlocks(md)) {
      if (room <= 0) { cut = true; break; }
      if (block.tagName === 'UL' || block.tagName === 'OL') {
        const items = [...block.children];
        items.slice(room).forEach(li => { li.remove(); cut = true; });
        room -= Math.min(room, items.length);
      } else room--;
      box.append(block);
    }
    if (box.lastElementChild && box.lastElementChild.tagName === 'H4') box.lastElementChild.remove();
    if (cut) box.append(h('p', {}, h('a', { href: url }, 'Full release notes →')));
    return box;
  }
  const count = n => Number(n).toLocaleString('en-US');
  // Each release carries the Windows installer and, from v0.5.4-beta.1, the Android app (.apk). platform: 'windows'
  // or 'android' lists only that one's files (the Install page's two panels); none lists both, under their names.
  const isApp = a => /\.apk$/i.test(a.name);
  const PLATFORMS = { windows: a => !isApp(a), android: isApp };
  function release(id, all, platform) {
    const box = document.getElementById(id || 'release');
    if (!box) return;
    const repo = box.dataset.repo;
    getJSON(`https://api.github.com/repos/${repo}/releases?per_page=100`).then(list => {
      box.textContent = '';
      // GitHub counts every asset download: the Home page's tile shows the total over all releases.
      const total = list.reduce((n, r) => n + r.assets.reduce((m, a) => m + (a.download_count || 0), 0), 0);
      const tile = document.getElementById('stat-downloads');
      if (tile) tile.textContent = count(total);
      if (!list.length) {
        box.append(h('p', {}, 'No release has been published yet.'),
          h('p', { class: 'dim' }, 'Releases will appear here as soon as one is out.'));
        return;
      }
      if (platform) list = list.filter(r => r.assets.some(PLATFORMS[platform]));
      if (!list.length) {
        box.append(h('p', {}, platform === 'android' ? 'No Android release has been published yet.' : 'No release has been published yet.'));
        return;
      }
      const files = items => h('ul', { class: 'assets' }, items.map(a =>
        h('li', {}, h('a', { href: a.browser_download_url }, a.name),
          h('span', { class: 'dim' }, `${size(a.size)} · ${count(a.download_count || 0)} ${a.download_count === 1 ? 'download' : 'downloads'}`))));
      const show = (r, open) => {
        const date = (r.published_at || r.created_at || '').slice(0, 10);
        let assets;
        if (platform) assets = files(r.assets.filter(PLATFORMS[platform]));
        else {
          const win = r.assets.filter(PLATFORMS.windows), app = r.assets.filter(PLATFORMS.android);
          assets = app.length ? h('div', {}, h('h4', {}, 'Windows'), files(win), h('h4', {}, 'Android'), files(app)) : files(win);
        }
        let notes = (r.body || '').trim();
        // Keep shared changes in both panels. Each panel already lists its own files.
        if (platform) {
          notes = notes.split(/^(?=#{1,3} )/m).filter(part => {
            const heading = part.match(/^#{1,3} +(.+)/)?.[1].trim() || '';
            if (/^downloads$/i.test(heading)) return false;
            const windows = /\bwindows\b/i.test(heading);
            const android = /\bandroid\b/i.test(heading);
            return windows === android || (platform === 'windows' ? windows : android);
          }).join('').trim();
        }
        return h('div', { class: open ? '' : 'older' },
          h('h3', {}, r.name || r.tag_name, r.prerelease ? ' (pre-release)' : ''),
          h('p', { class: 'dim' }, `${r.tag_name} · ${date}`),
          open && notes ? releaseNotes(notes, r.html_url) : null,
          r.assets.length ? assets : h('p', {}, h('a', { href: r.html_url }, 'Release page →')));
      };
      box.append(show(list[0], true));
      if (all) list.slice(1, 6).forEach(r => box.append(show(r, false)));
      if (platform === 'android') box.append(h('p', {}, h('a', { href: list[0].html_url }, 'Release notes →')));
      else box.append(h('p', {}, h('a', { href: `https://github.com/${repo}/releases` }, 'All releases →')));
    }).catch(e => {
      const tile = document.getElementById('stat-downloads');
      if (tile) tile.textContent = '—';
      box.textContent = '';
      if (e.message === '404') { box.append(h('p', {}, 'No release has been published yet.')); return; }
      box.append(h('p', {}, 'Releases could not be loaded right now. ',
        h('a', { href: `https://github.com/${repo}/releases` }, 'See them on GitHub →')));
    });
  }

  /* ------------------------------------------------ text filters */
  function filterList(inputId, items, textOf) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const run = () => {
      const words = norm(input.value).split(/\s+/).filter(Boolean);
      for (const el of items()) {
        const text = norm(textOf(el));
        el.hidden = !words.every(w => text.includes(w));
      }
    };
    input.addEventListener('input', run);
  }
  function featureFilter() {
    filterList('feature-filter', () => document.querySelectorAll('.feature'), el => el.textContent);
  }
  function changeFilter() {
    filterList('change-filter', () => document.querySelectorAll('.log li, .release-entry'), el => el.textContent);
    const input = document.getElementById('change-filter');
    input && input.addEventListener('input', () => {
      const releases = document.getElementById('releases');
      if (releases) releases.hidden = !releases.querySelector('.release-entry:not([hidden])');
      document.querySelectorAll('.day').forEach(d => {
        d.hidden = ![...d.querySelectorAll('.log li')].some(li => !li.hidden);
      });
    });
  }

  /* ------------------------------------------------ partners */
  const STAGE_ORDER = ['Fresh', 'In-Training', 'Rookie', 'Champion', 'Ultimate'];
  function requirements(req, fields, names) {
    const r = Object.fromEntries(fields.map((f, i) => [f, req[i]]));
    const rows = [];
    const stats = [['hp', 'HP'], ['mp', 'MP'], ['offense', 'Offense'], ['defense', 'Defense'], ['speed', 'Speed'], ['brains', 'Brains']];
    for (const [k, label] of stats) if (r[k] > 0) rows.push([label, `≥ ${r[k]}`]);
    if (r.care >= 0) rows.push(['Care mistakes', `${r.flags & 16 ? '≤' : '≥'} ${r.care}`]);
    if (r.weight >= 0) rows.push(['Weight', `${Math.max(0, r.weight - 5)}–${r.weight + 5}`]);
    const bonus = [];
    if (r.digimon > 0) bonus.push(['Bonus: was', names[r.digimon] || '#' + r.digimon]);
    if (r.discipline >= 0) bonus.push(['Bonus: discipline', `≥ ${r.discipline}`]);
    if (r.happiness >= 0) bonus.push(['Bonus: happiness', `≥ ${r.happiness}`]);
    if (r.battles >= 0) bonus.push(['Bonus: battles', `${r.flags & 1 ? '≤' : '≥'} ${r.battles}`]);
    if (r.techs >= 0) bonus.push(['Bonus: techniques', `≥ ${r.techs}`]);
    return rows.concat(bonus);
  }
  function partners() {
    const grid = $('#partner-grid'), detail = $('#partner-detail');
    let data, mode = 'digidestined', selected = null;
    const search = $('#partner-search'), onlyNew = $('#only-new');
    const info = {};

    function select(id, push) {
      selected = id;
      if (push) history.replaceState(null, '', '#' + id);
      grid.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.id === String(id))));
      renderDetail();
      if (push && matchMedia('(max-width: 860px)').matches) detail.scrollIntoView({ block: 'start' });
    }
    function chip(id, inMode) {
      const p = info[id] || {};
      const name = data.names[id] || '#' + id;
      if (!inMode) return h('span', { class: 'chip ghost', title: 'Not a partner in this mode' }, name);
      return h('button', { type: 'button', class: 'chip', 'data-id': id, onclick: () => select(id, true) },
        p.icon ? h('img', { class: 'icon', src: p.icon, alt: '', width: 20, height: 20, loading: 'lazy' }) : null,
        h('span', { class: 'dot ' + (p.type || ''), title: p.type || '' }), name);
    }
    function renderDetail() {
      const entry = data[mode][selected];
      detail.textContent = '';
      if (!entry) { detail.append(h('p', { class: 'dim' }, 'Choose a partner.')); return; }
      const p = info[selected] || {};
      const routes = data[mode];
      const reqs = requirements(entry.req, data.fields, data.names);
      detail.append(...[
        h('div', { class: 'detail-head' },
          h('div', { class: 'portrait' + (p.icon ? '' : ' empty'), 'aria-hidden': 'true' },
            p.icon ? h('img', { src: p.icon, alt: '', width: 64, height: 64 }) : (data.names[selected] || '?')[0]),
          h('h2', {}, data.names[selected])),
        h('p', { class: 'meta' }, [entry.stage, p.type, (p.elements || []).join(' / ')].filter(Boolean).join(' · ')),
        p.new ? h('p', { class: 'note' }, 'New to the port: a Digidestined partner.') : null,
        p.note ? h('p', { class: 'note' }, p.note) : null,
        h('h4', {}, 'Comes from'),
        entry.from.length ? h('div', { class: 'chips' }, entry.from.map(id => chip(id, id in routes)))
          : h('p', { class: 'dim' }, entry.stage === 'Fresh' ? 'Hatches from an egg.' : 'No regular route in.'),
        h('h4', {}, 'Evolves into'),
        entry.to.length ? h('div', { class: 'chips' }, entry.to.map(id => chip(id, id in routes)))
          : h('p', { class: 'dim' }, 'A final form.'),
        h('h4', {}, 'To evolve into it'),
        reqs.length ? h('table', { class: 'req' }, h('tbody', {}, reqs.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))))
          : h('p', { class: 'dim' }, 'No regular requirements (a special event or an egg).'),
        reqs.length ? h('p', { class: 'dim' }, 'The game scores four groups: stats, care mistakes, weight and any one bonus. Three of the four are enough.') : null
      ].filter(Boolean));
    }
    function renderGrid() {
      const words = norm(search.value).split(/\s+/).filter(Boolean);
      const routes = data[mode];
      grid.textContent = '';
      let shown = 0;
      for (const stage of STAGE_ORDER) {
        const ids = Object.keys(routes).filter(id => routes[id].stage === stage).filter(id => {
          const p = info[id] || {};
          if (onlyNew.checked && !p.new) return false;
          const text = norm([data.names[id], p.type, (p.elements || []).join(' '), stage].join(' '));
          return words.every(w => text.includes(w));
        }).sort((a, b) => data.names[a].localeCompare(data.names[b]));
        if (!ids.length) continue;
        shown += ids.length;
        grid.append(h('section', { class: 'stage-group' }, h('h3', {}, `${stage} (${ids.length})`),
          h('div', { class: 'chips' }, ids.map(id => {
            const c = chip(id, true);
            if (info[id] && info[id].new && mode === 'digidestined') c.append(h('span', { class: 'new' }, 'NEW'));
            c.setAttribute('aria-pressed', String(id === String(selected)));
            return c;
          }))));
      }
      if (!shown) grid.append(h('p', { class: 'dim' }, 'No partner matches.'));
    }
    document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      onlyNew.disabled = mode === 'classic';
      if (mode === 'classic') onlyNew.checked = false;
      if (!(selected in data[mode])) selected = null;
      renderGrid(); renderDetail();
    }));
    search.addEventListener('input', renderGrid);
    onlyNew.addEventListener('change', renderGrid);
    getJSON('data/partners.json').then(d => {
      data = d;
      d.partners.forEach(p => { info[p.id] = p; });
      const start = location.hash.slice(1);
      selected = start in d.digidestined ? start : '3';
      renderGrid(); renderDetail();
    }).catch(() => { grid.textContent = 'The partner data could not be loaded.'; });
  }

  /* ------------------------------------------------ guild */
  function sortable(table, rows, columns, render) {
    let key = null, dir = 1;
    table.querySelectorAll('th').forEach((th, i) => {
      const col = columns[i];
      if (!col) return;
      const btn = h('button', { type: 'button' }, th.textContent);
      th.textContent = ''; th.append(btn);
      btn.addEventListener('click', () => {
        dir = key === col ? -dir : 1; key = col;
        table.querySelectorAll('th').forEach(x => x.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
        rows.sort((a, b) => {
          const x = a[col], y = b[col];
          const nx = parseFloat(x), ny = parseFloat(y);
          return (isNaN(nx) || isNaN(ny) ? String(x).localeCompare(String(y)) : nx - ny) * dir;
        });
        render();
      });
    });
  }
  function guild() {
    getJSON('data/guild.json').then(d => {
      /* contracts */
      const qt = $('#quest-table tbody'), cat = $('#quest-category'), time = $('#quest-time'), qs = $('#quest-search');
      [...new Set(d.quests.map(q => q.category))].forEach(c => cat.append(h('option', { value: c }, c)));
      [...new Set(d.quests.map(q => q.time))].filter(t => t !== 'Any').forEach(t => time.append(h('option', { value: t }, t)));
      const quests = d.quests.slice();
      const drawQuests = () => {
        const words = norm(qs.value).split(/\s+/).filter(Boolean);
        qt.textContent = '';
        let n = 0;
        for (const q of quests) {
          if (cat.value && q.category !== cat.value) continue;
          if (time.value && q.time !== time.value) continue;
          const text = norm([q.id, q.name, q.category, q.target, q.boss, q.recruit].join(' '));
          if (!words.every(w => text.includes(w))) continue;
          n++;
          qt.append(h('tr', {}, h('td', {}, q.id), h('td', {}, q.name), h('td', {}, q.category),
            h('td', {}, q.target || q.recruit || ''), h('td', {}, h('span', { class: 'tag ' + q.time }, q.time || 'Any')),
            h('td', { class: 'num' }, q.kills || '–'), h('td', { class: 'num' }, q.qp)));
        }
        $('#quest-count').textContent = `${n} of ${quests.length}`;
      };
      [cat, time].forEach(x => x.addEventListener('change', drawQuests));
      qs.addEventListener('input', drawQuests);
      sortable($('#quest-table'), quests, ['id', 'name', 'category', 'target', 'time', 'kills', 'qp'], drawQuests);
      drawQuests();

      /* bosses */
      const bosses = $('#bosses');
      d.quests.filter(q => q.type === 'Boss').forEach(q => bosses.append(h('article', { class: 'card' },
        h('h3', {}, q.boss), h('p', {}, q.target), h('p', { class: 'dim' }, q.unlock),
        q.skills.length ? h('p', {}, 'Techniques: ' + q.skills.join(', ')) : null,
        h('p', { class: 'dim' }, `${q.qp} QP` + (q.essence ? ` · ${q.essence} of each stage essence` : '')))));

      /* mastery */
      const mt = $('#mastery-table tbody');
      d.mastery.forEach(m => mt.append(h('tr', {}, h('td', {}, m.skill), h('td', { class: 'num' }, m.tier),
        h('td', { class: 'num' }, m.qp), h('td', {}, `${m.bonus} ${m.unit}`), h('td', { class: 'dim' }, m.notes))));

      /* cards */
      const ct = $('#card-table tbody'), only = $('#cards-only');
      const drawCards = () => {
        ct.textContent = '';
        d.cards.filter(c => !only.checked || c.drops).forEach(c => ct.append(h('tr', {}, h('td', {}, c.digimon),
          h('td', {}, c.card || '–'), h('td', { class: 'num' }, c.spots), h('td', { class: 'dim' }, c.zones))));
      };
      only.addEventListener('change', drawCards);
      drawCards();
    }).catch(() => { $('#quest-table tbody').append(h('tr', {}, h('td', { colspan: 7 }, 'The guild data could not be loaded.'))); });
  }

  /* ------------------------------------------------ visitors (GoatCounter's public total, when the site has one) */
  function visitors(code) {
    const tile = document.getElementById('stat-visitors');
    if (!tile) return;
    getJSON(`https://${code}.goatcounter.com/counter/TOTAL.json`)
      .then(d => { tile.textContent = d.count; })  // already formatted by GoatCounter, e.g. "1,234"
      .catch(() => { tile.textContent = '—'; });
  }

  window.DW = { release, visitors, featureFilter, changeFilter, partners, guild };
})();
