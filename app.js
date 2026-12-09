const PLAYGROUND = 'https://play.rust-lang.org';
const main = document.getElementById('main');
const nav = document.getElementById('nav');

const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  del(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

const REPO = 'https://github.com/romanzdk/rust-for-pythonistas';
const THEMES = [
  ['light', '☀', 'Light'],
  ['dark', '☾', 'Dark'],
  ['system', '◐', 'System'],
];
const currentTheme = () => document.documentElement.dataset.theme || 'system';
function setTheme(theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  try {
    if (theme === 'system') localStorage.removeItem('rfp-theme');
    else localStorage.setItem('rfp-theme', theme);
  } catch {}
  document.querySelectorAll('[data-set-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === theme)));
}
const themeSwitch = () =>
  `<div class="theme" role="group" aria-label="Color theme">${THEMES.map(
    ([t, icon, label]) => `<button type="button" data-set-theme="${t}" aria-pressed="${currentTheme() === t}" title="${label} theme">${icon}<span>${label}</span></button>`,
  ).join('')}</div>`;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-set-theme]');
  if (b) setTheme(b.dataset.setTheme);
});

const SITE = 'https://romanzdk.github.io/rust-for-pythonistas/';
const TOOLS = [
  ['phrasebook', '📖 Phrasebook'],
  ['errors', '🧭 Error index'],
  ['stories', '🏭 Real-world rewrites'],
  ['review', '🔁 Review'],
];
const EXERCISE_IDS = new Set(LESSONS.flatMap((l) => [l.id, ...(l.translate ? [`${l.id}/translate`] : [])]));
const solved = () => new Set(store.get('rfp-solved', []));
function markSolved(id) {
  store.set('rfp-solved', [...solved().add(id)]);
  renderNav();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const normalize = (s) => s.split('\n').map((l) => l.trimEnd()).join('\n').trim();
const playLink = (src) => `${PLAYGROUND}/?version=stable&mode=debug&edition=2024&code=${encodeURIComponent(src)}`;

// Highlight the whole snippet (so multi-line strings/comments stay correct), then split it into
// lines, re-opening any <span> that was still open at a line break.
function highlightLines(src, lang) {
  const html = window.hljs ? hljs.highlight(src, { language: lang, ignoreIllegals: true }).value : esc(src);
  const lines = [];
  const open = [];
  let cur = '';
  for (const part of html.split(/(<span[^>]*>|<\/span>|\n)/)) {
    if (part === '\n') {
      lines.push(cur + '</span>'.repeat(open.length));
      cur = open.join('');
    } else if (part.startsWith('<span')) {
      open.push(part);
      cur += part;
    } else if (part === '</span>') {
      open.pop();
      cur += part;
    } else {
      cur += part;
    }
  }
  lines.push(cur + '</span>'.repeat(open.length));
  return lines;
}

function codeBlock(src, lang, side = '', marked = new Set()) {
  const lines = highlightLines(src, lang)
    .map((h, i) => {
      const n = i + 1;
      const m = marked.has(n);
      return `<div class="ln${m ? ' marked' : ''}" data-n="${n}"${m ? ' tabindex="0"' : ''}><span class="num">${n}</span><code>${h || ' '}</code></div>`;
    })
    .join('');
  return `<pre class="code" data-side="${side}"><div class="lines">${lines}</div></pre>`;
}

const inlineCode = (src, lang) => `<code class="inline">${window.hljs ? hljs.highlight(src, { language: lang, ignoreIllegals: true }).value : esc(src)}</code>`;

// Lessons are grouped into parts; a lesson with `part` starts a new group.
function parts() {
  const groups = [];
  LESSONS.forEach((l, i) => {
    if (l.part || !groups.length) groups.push({ title: l.part || '', items: [] });
    groups.at(-1).items.push([l, i]);
  });
  return groups;
}

function renderNav() {
  const current = location.hash.replace(/^#\/?/, '');
  const done = solved();
  nav.innerHTML =
    `<a class="brand" href="#/">Rust <span>for</span> Pythonistas</a>` +
    `<p class="progress">${[...done].filter((id) => EXERCISE_IDS.has(id)).length} / ${EXERCISE_IDS.size} exercises solved</p>` +
    TOOLS.map(([id, label]) => `<a class="phrase-link" href="#/${id}"${current.split('/')[0] === id ? ' aria-current="page"' : ''}>${label}</a>`).join('') +
    parts()
      .map(
        (p) =>
          `<p class="part">${esc(p.title)}</p><ol start="${p.items[0][1] + 1}">` +
          p.items
            .map(
              ([l]) =>
                `<li><a href="#/${l.id}"${l.id === current ? ' aria-current="page"' : ''}>${esc(l.title)}${done.has(l.id) ? ' <span class="check" title="Exercise solved">✓</span>' : ''}</a></li>`,
            )
            .join('') +
          '</ol>',
      )
      .join('') +
    `<div class="nav-foot">${themeSwitch()}
      <p class="links"><a href="${REPO}" target="_blank" rel="noopener">★ Star on GitHub ↗</a> · <a href="https://romanzdk.com" target="_blank" rel="noopener">romanzdk.com ↗</a></p></div>`;
}

function renderHome() {
  document.title = 'Rust for Pythonistas';
  const done = solved();
  const next = LESSONS.find((l) => !done.has(l.id)) || LESSONS[0];
  const label = done.size ? `Continue: ${esc(next.title)}` : 'Start lesson 1';
  main.innerHTML = `
    <section class="hero">
      <p class="eyebrow">A course for people who already know Python</p>
      <h1>Learn to read Rust using the Python you already know</h1>
      <p class="lead">Every idea is shown twice, as Python you would write and as the Rust that does the same thing, side by side.
      The goal is modest on purpose: read Rust code and make small, safe changes to it. You won't write large programs here.</p>
      <p><a class="button primary" href="#/${next.id}">${label} →</a><a class="button" href="#/phrasebook">📖 Phrasebook</a><a class="button" href="${REPO}" target="_blank" rel="noopener">★ Star on GitHub</a></p>
      <p class="why">I made this course to learn Rust myself. I learn best by analogy: seeing something I already know next to
      the new thing. So every idea starts in Python and then shows the Rust. If you learn the same way, I hope it helps you too.
      <span>— <a href="https://romanzdk.com" target="_blank" rel="noopener">Roman</a></span></p>
    </section>
    <section class="how">
      <div><b>1 · Side by side</b><p>Python next to Rust. Hover a marked Rust line to see the matching Python line and a short note. Then: where the Python analogy breaks.</p></div>
      <div><b>2 · Read it</b><p>Short questions: what does this print, does it compile, what type is this? No running, just reading.</p></div>
      <div><b>3 · Change it</b><p>A small edit to real Rust code. Press Run and it compiles on the official Rust Playground.</p></div>
      <div><b>4 · Translate it</b><p>A short Python program. Write the Rust that prints the same thing.</p></div>
      <div><b>5 · Cheat card</b><p>Python on the left, Rust on the right. The <a href="#/phrasebook">phrasebook</a> puts every card in one searchable page.</p></div>
    </section>
    <p class="muted tools-line">Also: <a href="#/phrasebook">📖 Phrasebook</a>, every Python → Rust row in one place ·
      <a href="#/errors">🧭 Error index</a>, the compiler errors you'll meet, explained ·
      <a href="#/stories">🏭 Real-world rewrites</a>, what companies gained (and risked) by moving to Rust · <a href="#/review">🔁 Review</a>, mixed
      questions from lessons you've opened.</p>
    <h2>Lessons</h2>
    ${parts()
      .map(
        (p) =>
          `<h3 class="part">${esc(p.title)}</h3><ol class="cards">${p.items
            .map(
              ([l, i]) =>
                `<li><a href="#/${l.id}"><span class="num">${i + 1}</span><b>${esc(l.title)}${done.has(l.id) ? ' <span class="check">✓</span>' : ''}</b><span>${esc(l.summary)}</span></a></li>`,
            )
            .join('')}</ol>`,
      )
      .join('')}
    ${done.size ? '<p class="muted"><button class="link" id="reset-progress">Reset my progress</button></p>' : ''}`;
  const reset = document.getElementById('reset-progress');
  if (reset)
    reset.onclick = () => {
      store.del('rfp-solved');
      EXERCISE_IDS.forEach((id) => store.del(`rfp-draft-${id}`));
      route();
    };
}

function renderNotFound(id) {
  document.title = 'Lesson not found · Rust for Pythonistas';
  main.innerHTML = `
    <section class="hero">
      <h1>Lesson not found</h1>
      <p class="lead">There is no lesson at <code>#/${esc(id)}</code>.</p>
      <p><a class="button primary" href="#/">← Back to the start page</a></p>
    </section>`;
}

const reportLink = (l, where) => {
  const n = LESSONS.indexOf(l) + 1;
  const body = `**Lesson:** ${n}. ${l.title} (${SITE}#/${l.id})\n\n**Where and what:** ${where}: \n\n**What it should say instead** (optional):\n`;
  return `${REPO}/issues/new?title=${encodeURIComponent(`[${l.id}] `)}&body=${encodeURIComponent(body)}`;
};

function exampleHTML(ex, lesson) {
  const links = (ex.links || []).map(([rs, py, note]) => ({ rs, py: py == null ? [] : [].concat(py), note }));
  const rsMarked = new Set(links.map((l) => l.rs));
  const pyMarked = new Set(links.flatMap((l) => l.py));
  const rsLang = ex.rsLang || 'rust';
  const x = ex.excerpt;
  const play = x
    ? `<a class="play" href="https://github.com/${x.repo}/blob/${x.commit}/${x.path}#L${x.from}-L${x.to}" target="_blank" rel="noopener">View on GitHub ↗</a>`
    : rsLang === 'rust' && !ex.files && !ex.run ? `<a class="play" href="${playLink(ex.rs)}" target="_blank" rel="noopener">Open in Playground ↗</a>` : '';
  return {
    links,
    html: `
    <section class="example">
      <h3>${esc(ex.title)}</h3>
      ${ex.text ? `<div class="prose">${ex.text}</div>` : ''}
      <div class="pair">
        <figure class="panel"><figcaption>${esc(ex.pyLabel || 'Python')}</figcaption>${codeBlock(ex.py, ex.pyLang || 'python', 'py', pyMarked)}</figure>
        <figure class="panel"><figcaption>${esc(ex.rsLabel || 'Rust')} ${ex.rsError ? '<span class="badge bad">does not compile</span>' : ''}${play}</figcaption>
          ${codeBlock(ex.rs, rsLang, 'rs', rsMarked)}</figure>
      </div>
      ${links.length ? '<div class="note" aria-live="polite"><p class="muted">Hover over or tap a <span class="marker">marked</span> line to see what it means.</p></div>' : ''}
      ${ex.run ? runHTML(ex) : ex.pyOut
        ? `<div class="pair outputs"><div class="output"><span>Python prints</span><pre>${esc(ex.pyOut)}</pre></div><div class="output"><span>Rust prints</span><pre>${esc(ex.out)}</pre></div></div>`
        : ex.out ? `<div class="output"><span>${ex.rsError ? 'Python prints' : ex.pyError ? 'Rust prints' : 'Both print'}</span><pre>${esc(ex.out)}</pre></div>` : ''}
      ${ex.pyError ? `<div class="output bad"><span>Python crashes at run time with</span><pre>${esc(ex.pyError)}</pre></div>` : ''}
      ${ex.rsError ? `<div class="output bad"><span>Rust compiler says</span><pre>${esc(ex.rsError)}</pre></div>` : ''}
      ${fixHTML(ex)}
      <p class="report"><a href="${reportLink(lesson, `example "${ex.title}"`)}" target="_blank" rel="noopener">Report a mistake in this example ↗</a></p>
    </section>`,
  };
}

// A terminal session: show the input files, the two commands, then what both programs print.
function runHTML(ex) {
  const r = ex.run;
  const q = (a) => (/^[\w./-]+$/.test(a) ? a : `'${a}'`);
  const env = Object.entries(r.env || {}).map(([k, v]) => `${k}=${q(v)} `).join('');
  const args = (r.args || []).map(q).join(' ');
  const stdin = r.stdin ? ` < ${r.stdin}` : '';
  const files = Object.entries(r.files || {}).map(([name, text]) => `<span class="prompt">$ cat ${esc(name)}</span>\n${esc(text.replace(/\n$/, ''))}\n`).join('');
  const lines = [`python main.py ${args}`.trim(), `cargo run -- ${args}`.trim().replace(/ --$/, '')].map((c) => `$ ${env}${c}${stdin}`);
  const width = Math.max(...lines.map((l) => l.length));
  const cmd = (i, who) => `<span class="prompt">${esc(lines[i].padEnd(width))}</span>   <span class="who"># ${who}</span>\n`;
  const out = (ex.out ? esc(ex.out) + '\n' : '') + (r.stderr ? `<span class="err">${esc(r.stderr)}</span>   <span class="who"># to stderr</span>\n` : '');
  const code = r.exitCode ? `<span class="prompt">$ echo $?</span>\n${r.exitCode}\n` : '';
  return `<div class="output terminal"><span>Run it: both print the same</span><pre>${files}${cmd(0, 'Python')}${cmd(1, 'Rust')}${out}${code}</pre></div>`;
}

function fixHTML(ex) {
  const fixOut = ex.fixOut ?? ex.out;
  const fixes = [
    ex.pyFix && { label: 'Python, fixed', src: ex.pyFix, lang: 'python', out: ex.pyFixOut ?? fixOut },
    ex.rsFix && { label: 'Rust, fixed', src: ex.rsFix, lang: 'rust', out: fixOut },
  ].filter(Boolean);
  if (!fixes.length) return '';
  return `<details class="fix"><summary>Show the fixed version</summary>
    ${ex.fixNote ? `<p>${ex.fixNote}</p>` : ''}
    <div class="pair">${fixes
      .map(
        (f) => `<figure class="panel"><figcaption>${f.label}${
          f.lang === 'rust' ? `<a class="play" href="${playLink(f.src)}" target="_blank" rel="noopener">Open in Playground ↗</a>` : ''
        }</figcaption>${codeBlock(f.src, f.lang)}${f.out ? `<div class="output fix-out"><span>Prints</span><pre>${esc(f.out)}</pre></div>` : ''}</figure>`,
      )
      .join('')}</div></details>`;
}

function wireExample(sec, links) {
  if (!links.length) return;
  const note = sec.querySelector('.note');
  const find = (side, nums) => nums.map((n) => sec.querySelector(`.code[data-side="${side}"] .ln[data-n="${n}"]`)).filter(Boolean);
  const show = (e) => {
    const ln = e.target.closest('.ln.marked');
    if (!ln) return;
    const side = ln.closest('.code').dataset.side;
    const n = Number(ln.dataset.n);
    const hits = links.filter((l) => (side === 'rs' ? l.rs === n : l.py.includes(n)));
    sec.querySelectorAll('.ln.lit').forEach((el) => el.classList.remove('lit'));
    hits.forEach((l) => [...find('rs', [l.rs]), ...find('py', l.py)].forEach((el) => el.classList.add('lit')));
    note.innerHTML = hits.map((l) => `<p><b>Rust line ${l.rs}${l.py.length ? ` ↔ Python line ${l.py.join(', ')}` : ''}:</b> ${l.note}</p>`).join('');
  };
  sec.addEventListener('mouseover', show);
  sec.addEventListener('focusin', show);
  sec.addEventListener('click', show);
}

function quizHTML(q, k) {
  const options = q.type === 'compiles' ? ['Yes, it compiles', 'No, it does not compile'] : q.options;
  const answer = q.type === 'compiles' ? (q.answer ? 0 : 1) : q.answer;
  const opt = (o) => (q.type === 'output' ? `<pre>${esc(o)}</pre>` : o);
  return `
    <div class="quiz" data-answer="${answer}">
      <p class="q"><span class="qn">Q${k + 1}.</span> ${q.q}</p>
      ${q.code ? codeBlock(q.code, q.lang || 'rust') : ''}
      <div class="options">${options.map((o, j) => `<button data-j="${j}">${opt(o)}</button>`).join('')}</div>
      <div class="explain" hidden>${q.explain}</div>
    </div>`;
}

function wireQuiz(el) {
  const answer = Number(el.dataset.answer);
  el.querySelectorAll('.options button').forEach((b) => {
    b.onclick = () => {
      const right = Number(b.dataset.j) === answer;
      el.querySelectorAll('.options button').forEach((o) => {
        o.disabled = true;
        if (Number(o.dataset.j) === answer) o.classList.add('right');
      });
      if (!right) b.classList.add('wrong');
      const ex = el.querySelector('.explain');
      ex.hidden = false;
      ex.insertAdjacentHTML('afterbegin', `<b>${right ? 'Correct!' : 'Not quite.'}</b> `);
    };
  });
}

async function runRust(src, test = false) {
  const res = await fetch(`${PLAYGROUND}/execute`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ channel: 'stable', mode: 'debug', edition: '2024', crateType: test ? 'lib' : 'bin', tests: test, backtrace: false, code: src }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const cleanStderr = (s) =>
  s
    .split('\n')
    .filter((l) => !/^\s*(Compiling|Finished|Running) /.test(l))
    .join('\n')
    .trim();

function exerciseHTML(ex, intro = '') {
  return `<div class="exercise">
        <div class="prose">${ex.task}</div>
        ${intro}
        ${ex.test
          ? '<p class="muted">This code has no <code>main</code>. <b>Run</b> runs its tests (<code>cargo test</code>). The goal is for all of them to pass.</p>'
          : `<div class="output"><span>Expected output</span><pre>${esc(ex.expected)}</pre></div>`}
        <div class="editor-wrap"><textarea spellcheck="false" aria-label="Rust code editor"></textarea></div>
        <div class="actions">
          <button class="primary run" title="Ctrl/Cmd + Enter">▶ Run</button>
          <button class="reset">Reset</button>
          ${ex.hint ? '<button class="show-hint">Hint</button>' : ''}
          <button class="show-solution">Show solution</button>
        </div>
        ${ex.hint ? `<p class="hint" hidden>💡 ${ex.hint}</p>` : ''}
        <div class="result" aria-live="polite"></div>
      </div>`;
}

function wireExercise(box, ex, lesson, id) {
  const key = `rfp-draft-${id}`;
  const $ = (sel) => box.querySelector(sel);
  const ta = $('textarea');
  ta.value = store.get(key, ex.starter);
  const btn = $('.run');
  const run = () => btn.click();
  const ed = window.CodeMirror
    ? CodeMirror.fromTextArea(ta, {
        mode: 'rust',
        lineNumbers: true,
        indentUnit: 4,
        viewportMargin: Infinity,
        extraKeys: { 'Ctrl-Enter': run, 'Cmd-Enter': run, Tab: (cm) => cm.replaceSelection('    ') },
      })
    : { getValue: () => ta.value, setValue: (v) => (ta.value = v), on: (_, f) => ta.addEventListener('input', f) };
  ed.on('change', () => store.set(key, ed.getValue()));

  const result = $('.result');
  btn.onclick = async () => {
    btn.disabled = true;
    result.className = 'result';
    result.innerHTML = '<p class="muted">Compiling on the Rust Playground… (usually a few seconds)</p>';
    const src = ed.getValue();
    try {
      const r = await runRust(src, !!ex.test);
      const out = normalize(r.stdout);
      const err = cleanStderr(r.stderr);
      if (ex.test && r.success) {
        result.className = 'result ok';
        result.innerHTML = `<p><b>✅ Solved!</b> All tests pass. ${nextLink(lesson)}</p><pre>${esc(out)}</pre>`;
        markSolved(id);
      } else if (ex.test && out.includes('test result: FAILED')) {
        result.className = 'result warn';
        result.innerHTML = `<p><b>It compiles, but a test fails.</b> Read the <code>left</code> / <code>right</code> lines: they show what the code gave and what the test expected.</p><pre>${esc(out)}</pre>`;
      } else if (!ex.test && r.success && out === normalize(ex.expected)) {
        result.className = 'result ok';
        result.innerHTML = `<p><b>✅ Solved!</b> The output matches. ${nextLink(lesson)}</p><pre>${esc(out)}</pre>`;
        markSolved(id);
      } else if (!ex.test && r.success) {
        result.className = 'result warn';
        result.innerHTML = `<p><b>It compiles and runs, but the output is different.</b></p>
          <div class="cmp"><div><span>Your output</span><pre>${esc(out) || '(nothing)'}</pre></div>
          <div><span>Expected</span><pre>${esc(normalize(ex.expected))}</pre></div></div>`;
      } else {
        result.className = 'result bad';
        const known = [...new Set([...err.matchAll(/error\[(E\d{4})\]/g)].map((m) => m[1]))].filter((c) => ERRORS.some((e) => e.code === c));
        result.innerHTML = `<p><b>It didn't compile, or it crashed.</b> Read the first error from the top. It usually names the line and often suggests the fix.</p>
          ${known.length ? `<p>In the error index: ${known.map((c) => `<a href="#/errors/${c}">${c}</a>`).join(', ')}</p>` : ''}
          ${out ? `<pre>${esc(out)}</pre>` : ''}<pre class="stderr">${esc(err)}</pre>`;
      }
    } catch (e) {
      result.className = 'result bad';
      result.innerHTML = `<p><b>Couldn't reach the Rust Playground</b> (${esc(e.message)}). Check your connection, or
        <a href="${playLink(src)}" target="_blank" rel="noopener">open this code in the Playground ↗</a> and compare the output yourself.</p>`;
    } finally {
      btn.disabled = false;
    }
  };
  $('.reset').onclick = () => {
    ed.setValue(ex.starter);
    result.innerHTML = '';
  };
  $('.show-solution').onclick = () => {
    if (confirm('Replace your code with the solution?')) ed.setValue(ex.solution);
  };
  const hint = $('.show-hint');
  if (hint) hint.onclick = () => ($('.hint').hidden = false);
}

function nextLink(lesson) {
  const i = LESSONS.indexOf(lesson);
  const n = LESSONS[i + 1];
  return n ? `<a href="#/${n.id}">Next lesson: ${esc(n.title)} →</a>` : '<a href="#/">Back to all lessons</a>';
}

function renderLesson(i) {
  const l = LESSONS[i];
  document.title = `${l.title} · Rust for Pythonistas`;
  const examples = l.examples.map((ex) => exampleHTML(ex, l));
  store.set('rfp-seen', [...new Set([...store.get('rfp-seen', []), l.id])]);
  const prev = LESSONS[i - 1];
  const next = LESSONS[i + 1];
  main.innerHTML = `
    <article class="lesson">
      <p class="eyebrow">Lesson ${i + 1} of ${LESSONS.length}</p>
      <h1>${esc(l.title)}</h1>
      <div class="prose intro">${l.intro}</div>

      <h2><span class="step">1</span> Side by side</h2>
      ${examples.map((e) => e.html).join('')}
      <aside class="breaks"><h3>Where the Python analogy breaks</h3><ul>${l.breaks.map((b) => `<li>${b}</li>`).join('')}</ul></aside>

      <h2><span class="step">2</span> Read it</h2>
      <p class="muted">Answer by reading the code. Don't run it.</p>
      ${l.quiz.map(quizHTML).join('')}

      <h2><span class="step">3</span> Change it</h2>
      <div id="change">${exerciseHTML(l.exercise)}</div>
${l.translate ? `
      <h2><span class="step">4</span> Translate it</h2>
      <div id="translate">${exerciseHTML(
        { task: '<p>Here is a short Python program. Write the Rust version: it should print exactly the same thing.</p>', ...l.translate },
        `<figure class="panel"><figcaption>Python</figcaption>${codeBlock(l.translate.py, 'python')}</figure>`,
      )}</div>` : ''}
      <h2><span class="step">${l.translate ? 5 : 4}</span> Cheat card</h2>
      ${cheatTable(l.cheat)}

      <p class="report-lesson">Found a mistake, or something unclear? <a href="${reportLink(l, 'the lesson')}" target="_blank" rel="noopener">Tell me on GitHub ↗</a><br>Did this help? <a href="${REPO}" target="_blank" rel="noopener">★ Star the course on GitHub</a> so others can find it.</p>
      <nav class="pager">
        ${prev ? `<a href="#/${prev.id}">← ${esc(prev.title)}</a>` : '<a href="#/">← All lessons</a>'}
        ${next ? `<a href="#/${next.id}">${esc(next.title)} →</a>` : '<a href="#/">All lessons →</a>'}
      </nav>
    </article>`;
  main.querySelectorAll('.example').forEach((sec, k) => wireExample(sec, examples[k].links));
  main.querySelectorAll('.quiz').forEach(wireQuiz);
  wireExercise(document.querySelector('#change .exercise'), l.exercise, l, l.id);
  if (l.translate) wireExercise(document.querySelector('#translate .exercise'), l.translate, l, `${l.id}/translate`);
}

const cheatTable = (rows, lesson = false) =>
  `<div class="table-wrap"><table class="cheat${lesson ? ' phrases' : ''}"><thead><tr><th>Python</th><th>Rust</th>${lesson ? '<th>Lesson</th>' : ''}</tr></thead><tbody>
    ${rows.map(([py, rs, l, i]) => `<tr data-text="${esc(`${py}\n${rs}`.toLowerCase())}"><td>${inlineCode(py, 'python')}</td><td>${inlineCode(rs, 'rust')}</td>${
      lesson ? `<td><a href="#/${l.id}">${i + 1}. ${esc(l.title)}</a></td>` : ''}</tr>`).join('')}
  </tbody></table></div>`;

function renderPhrasebook() {
  document.title = 'Phrasebook · Rust for Pythonistas';
  const rows = LESSONS.flatMap((l, i) => l.cheat.map(([py, rs]) => [py, rs, l, i]));
  main.innerHTML = `
    <article class="lesson">
      <p class="eyebrow">Every cheat card in one place</p>
      <h1>Python → Rust phrasebook</h1>
      <p class="lead">Search for the Python you know, like <code>append</code>, <code>range</code> or <code>except</code>, to find the
      Rust that does the same thing and the lesson that explains it.</p>
      <p><input id="phrase-search" type="search" placeholder="Search Python or Rust…" aria-label="Search the phrasebook" autocomplete="off"></p>
      <p class="muted" id="phrase-count"></p>
      ${cheatTable(rows, true)}
    </article>`;
  const input = document.getElementById('phrase-search');
  const count = document.getElementById('phrase-count');
  const filter = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    main.querySelectorAll('tbody tr').forEach((tr) => {
      const hit = words.every((w) => tr.dataset.text.includes(w));
      tr.hidden = !hit;
      shown += hit;
    });
    count.textContent = `${shown} of ${rows.length} rows`;
  };
  input.addEventListener('input', filter);
  filter();
  input.focus();
}

function renderStories() {
  document.title = 'Real-world rewrites · Rust for Pythonistas';
  const lessonLink = (id) => {
    const i = LESSONS.findIndex((l) => l.id === id);
    return `<a href="#/${id}">lesson ${i + 1}: ${esc(LESSONS[i].title)}</a>`;
  };
  const card = (s) => `<section class="story" id="story-${s.id}">
      <h3>${esc(s.company)}: ${esc(s.what)}</h3>
      <p class="muted">From <b>${esc(s.from)}</b> to <b>Rust</b> · ${esc(s.date)}</p>
      <p><b>Why:</b> ${s.why}</p>
      ${s.how}
      <p><b>Result:</b> ${s.result}</p>
      <p class="story-caveat"><b>Keep in mind:</b> ${s.caveat}</p>
      <p class="muted">Rust ideas behind it: ${s.lessons.map(lessonLink).join(', ')} ·
        Source: <a href="${s.source[1]}" target="_blank" rel="noopener">${esc(s.source[0])} ↗</a></p>
    </section>`;
  const group = (g) => STORIES.filter((s) => s.group === g).map(card).join('');
  main.innerHTML = `
    <article class="lesson">
      <p class="eyebrow">Why people choose Rust</p>
      <h1>Real-world rewrites</h1>
      <p class="lead">Companies have rewritten parts of their systems in Rust. Here is what each one wanted, what it did, and what
      it got. The numbers are what the companies say about themselves: read them as signs, not as promises for your project.</p>
      <h2>From Python</h2>
      ${group('python')}
      <h2>From other languages</h2>
      <p>These are not Python stories, but the reasons are the same ones you will meet in Python: speed spikes, memory use and cost.</p>
      ${group('other')}
      <aside class="breaks"><h3>What the stories have in common</h3><ul>
        <li><b>Small steps beat big switches.</b> GitGuardian, Cloudflare and Figma moved a part at a time, and could go back.</li>
        <li><b>Proving it behaves the same is the hard part.</b> Anthropic and Cloudflare compared the old and new systems on real traffic.</li>
        <li><b>Rust is rarely the only change.</b> PostHog also changed its design, so not all the gain comes from the language.</li>
        <li><b>It is not always worth it.</b> Anthropic's first step (only the parser) gave 8% to 10% and was not worth the cost. Discord's own post says not to rewrite everything just because.</li>
      </ul></aside>
    </article>`;
}

function renderErrors() {
  document.title = 'Error index · Rust for Pythonistas';
  const lessonLink = (id) => {
    const i = LESSONS.findIndex((l) => l.id === id);
    return `<a href="#/${id}">lesson ${i + 1}: ${esc(LESSONS[i].title)}</a>`;
  };
  main.innerHTML = `
    <article class="lesson">
      <p class="eyebrow">Compiler errors, explained</p>
      <h1>Error index</h1>
      <p class="lead">The errors you'll meet most while making small changes. Each one shows what Python would do, what the
      error means, a tiny program that causes it, and the fix. Search for the code (<code>E0382</code>) or a word from the
      message.</p>
      <p><input id="phrase-search" type="search" placeholder="Search errors…" aria-label="Search the error index" autocomplete="off"></p>
      <p class="muted" id="phrase-count"></p>
      ${ERRORS.map(
        (e) => `<section class="err-card" id="err-${e.code}" data-text="${esc(`${e.code} ${e.message} ${e.python} ${e.why}`.toLowerCase())}">
          <h3><code>error[${e.code}]</code> ${esc(e.message)}</h3>
          <p><b>In Python:</b> ${e.python}</p>
          <p><b>What it means:</b> ${e.why}</p>
          <div class="pair">
            <figure class="panel"><figcaption>Rust <span class="badge bad">does not compile</span></figcaption>${codeBlock(e.rs, 'rust')}</figure>
            <figure class="panel"><figcaption>Fixed<a class="play" href="${playLink(e.fix)}" target="_blank" rel="noopener">Open in Playground ↗</a></figcaption>${codeBlock(e.fix, 'rust')}
              <div class="output fix-out"><span>Prints</span><pre>${esc(e.out)}</pre></div></figure>
          </div>
          <p class="muted">Explained in ${lessonLink(e.lesson)} ·
            <a href="https://doc.rust-lang.org/error_codes/${e.code}.html" target="_blank" rel="noopener">official explanation ↗</a></p>
        </section>`,
      ).join('')}
    </article>`;
  const input = document.getElementById('phrase-search');
  const count = document.getElementById('phrase-count');
  const filter = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    main.querySelectorAll('.err-card').forEach((c) => {
      const hit = words.every((w) => c.dataset.text.includes(w));
      c.hidden = !hit;
      shown += hit;
    });
    count.textContent = `${shown} of ${ERRORS.length} errors`;
  };
  input.addEventListener('input', filter);
  filter();
}

function renderReview() {
  document.title = 'Review · Rust for Pythonistas';
  const seen = new Set(store.get('rfp-seen', []));
  const from = LESSONS.filter((l) => seen.has(l.id));
  const pool = (from.length ? from : LESSONS.slice(0, 3)).flatMap((l) => l.quiz.map((q) => [q, l]));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, 8);
  main.innerHTML = `
    <article class="lesson">
      <p class="eyebrow">Practice</p>
      <h1>Review</h1>
      <p class="lead">${picked.length} questions, mixed from ${from.length ? `the ${from.length} lesson${from.length > 1 ? 's' : ''} you've opened` : 'the first lessons (open a few lessons and the questions will follow you)'}.
      Answer by reading the code.</p>
      ${picked.map(([q, l], k) => `<div class="review-item"><p class="muted from">From <a href="#/${l.id}">lesson ${LESSONS.indexOf(l) + 1}: ${esc(l.title)}</a></p>${quizHTML(q, k)}</div>`).join('')}
      <p id="review-score" class="review-score" aria-live="polite"></p>
      <p><button class="primary" id="review-again">New questions</button></p>
    </article>`;
  main.querySelectorAll('.quiz').forEach(wireQuiz);
  const score = document.getElementById('review-score');
  main.addEventListener('click', (e) => {
    if (!e.target.closest('.options button')) return;
    const done = [...main.querySelectorAll('.quiz')].filter((q) => !q.querySelector('.explain').hidden);
    const right = done.filter((q) => !q.querySelector('.wrong')).length;
    score.textContent = done.length === picked.length ? `You got ${right} of ${picked.length} right.` : `${right} of ${done.length} right so far.`;
  });
  document.getElementById('review-again').onclick = () => {
    renderReview();
    window.scrollTo(0, 0);
  };
}

function route() {
  const id = location.hash.replace(/^#\/?/, '') || document.body.dataset.page || '';
  const [page, sub] = id.split('/');
  const i = LESSONS.findIndex((l) => l.id === id);
  if (id === 'phrasebook') renderPhrasebook();
  else if (page === 'errors') renderErrors(sub);
  else if (id === 'stories') renderStories();
  else if (id === 'review') renderReview();
  else if (!id) renderHome();
  else if (i < 0) renderNotFound(id);
  else renderLesson(i);
  renderNav();
  document.body.classList.remove('nav-open');
  const target = sub && document.getElementById(`err-${sub}`);
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

document.querySelector('.topbar .theme-slot').innerHTML = themeSwitch();
document.getElementById('menu').onclick = () => document.body.classList.toggle('nav-open');
window.addEventListener('hashchange', route);
route();
