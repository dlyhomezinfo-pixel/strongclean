(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = $('#header'), HEAD = () => header.offsetHeight;
  const CASES = window.CASES || [];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = d => d.replaceAll('-', '.');

  /* ---------- 아래에서 위로 등장 ---------- */
  const io = new IntersectionObserver(es => {
    let n = 0;
    es.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach(e => {
        if (!e.isIntersecting) return;
        if (n) e.target.style.setProperty('--d', Math.min(n * .1, .5) + 's');
        n++; e.target.classList.add('in'); io.unobserve(e.target);
      });
  }, { rootMargin: '0px 0px -7% 0px' });
  /* clip-path로 가려진 사진은 감지되지 않으므로 부모를 대신 관찰한다 */
  const photoIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { $('.photo', e.target).classList.add('in'); photoIO.unobserve(e.target); }
  }), { rootMargin: '0px 0px -18% 0px' });
  const watch = root => {
    $$('.rise,.h2,.line,.sparkle,.arm-box', root).forEach(el => io.observe(el));
    $$('.row', root).forEach(el => photoIO.observe(el));
  };

  /* ---------- 앞 화면을 고정하고 다음 화면이 아래에서 덮으며 올라온다 ---------- */
  const sheets = $$('.sheet').slice(0, -1);
  const pins = () => sheets.forEach(s => {
    s.style.setProperty('--pin', Math.min(0, innerHeight - s.offsetHeight) + 'px');
    s.classList.add('pin');
  });

  /* ---------- 사례 카드: 메인, 목록, 상세가 같은 카드를 쓴다 ---------- */
  const card = (c, full) => `<li class="case rise"><a href="case.html?id=${c.id}"><span class="thumb">${c.thumb
    ? `<img src="${esc(c.thumb)}" alt="" loading="lazy">`
    : '<span class="ph"><img src="images/arm.svg" alt="" loading="lazy"></span>'}</span>${full ? `<span class="cat">${esc(c.category)}</span>` : ''}<h3>${esc(c.title)}</h3>${full ? `<p>${esc(c.excerpt)}</p><time datetime="${c.date}">${day(c.date)}</time>` : ''}</a></li>`;

  const id = +new URLSearchParams(location.search).get('id');
  const current = CASES.find(c => c.id === id) || CASES[0];
  $$('[data-cases]').forEach(ul => {
    const m = ul.dataset.cases;
    if (m === 'all') return;
    const list = m === 'related'
      ? CASES.filter(c => c !== current).sort((a, b) => (b.category === current.category) - (a.category === current.category)).slice(0, 3)
      : CASES.slice(0, +m);
    ul.innerHTML = list.map(c => card(c)).join('');
  });

  /* 목록: 분야 선택 */
  const all = $('[data-cases="all"]');
  if (all) {
    const cats = ['전체', ...new Set(CASES.map(c => c.category))], box = $('#filters');
    box.innerHTML = cats.map(c => `<button type="button" aria-pressed="false">${esc(c)}</button>`).join('');
    const show = cat => {
      const l = CASES.filter(c => cat === '전체' || c.category === cat);
      $$('button', box).forEach(b => b.setAttribute('aria-pressed', b.textContent === cat));
      all.innerHTML = l.map(c => card(c, true)).join('');
      $('#count').innerHTML = `<b>${l.length}</b>개의 이야기`;
    };
    show('전체');
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) { show(b.textContent); watch(all); pins(); }
    });
  }

  /* 상세 */
  const post = $('#post');
  if (post && current) {
    const c = current;
    document.title = `${c.title} | 스트롱클린`;
    $('meta[name=description]').content = c.excerpt;
    $('#pCat').textContent = c.category; $('#pTitle').textContent = c.title; $('#pDate').textContent = day(c.date);
    post.innerHTML = `<div><article class="prose">${c.body}${c.faq ? `<div class="faq"><h2>${esc(c.faq[0])}</h2><p>${esc(c.faq[1])}</p></div>` : ''}</article>
      <p class="notice">이 글은 일반적인 배관 관리 안내입니다. 실제 원인과 작업 범위는 현장 상태에 따라 달라지며, 정확한 진단은 전문가와 상담해 주세요.</p></div>
      <aside class="side">${c.steps.length ? `<div class="box rise"><h2>작업 순서</h2><ol class="steps">${c.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>${c.note ? `<p>${esc(c.note)}</p>` : ''}</div>` : ''}
      ${c.checklist.length ? `<div class="box rise"><h2>상담 전 체크리스트</h2><ul class="checks">${c.checklist.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      <div class="box box-call rise"><p>24시간 출동 상담</p><a href="tel:1533-4619">1533-4619</a></div></aside>`;
    $$('figure,.prose>h2', post).forEach(f => f.classList.add('rise'));
    $$('figure img', post).forEach(im => {
      const fit = () => { if (im.naturalWidth > 940) im.classList.add('info'); pins(); };
      im.complete && im.naturalWidth ? fit() : im.addEventListener('load', fit);
    });
  }

  watch(document);
  pins(); addEventListener('resize', pins); addEventListener('load', pins);
  if (document.fonts) document.fonts.ready.then(pins);

  /* ---------- 고정된 화면 안쪽으로도 정확히 이동하도록 위치를 직접 계산 ---------- */
  const flowTop = el => {
    const s = el.closest('.sheet,.hero,.sub-hero'); let y = 0;
    if (!s) return 0;
    for (let p = s.previousElementSibling; p; p = p.previousElementSibling) y += p.offsetHeight + parseFloat(getComputedStyle(p).marginTop);
    y += parseFloat(getComputedStyle(s).marginTop);
    return y + el.getBoundingClientRect().top - s.getBoundingClientRect().top;
  };
  const go = (hash, smooth) => {
    const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el || el.id === 'main') return false;
    scrollTo({ top: el.id === 'top' ? 0 : flowTop(el) - HEAD(), behavior: smooth && !reduce ? 'smooth' : 'instant' });
    return true;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && go(a.getAttribute('href'), true)) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); menu(false); }
  });
  if (location.hash) addEventListener('load', () => setTimeout(() => go(location.hash), 60));

  /* ---------- 메뉴 ---------- */
  const mb = $('.menu-btn');
  function menu(o) { header.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); }
  mb.addEventListener('click', () => menu(!header.classList.contains('open')));
  addEventListener('keydown', e => e.key === 'Escape' && menu(false));

  /* ---------- 번호 복사 ---------- */
  const toast = $('#toast'); let tt;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const n = b.dataset.copy; let ok = true;
    try { await navigator.clipboard.writeText(n); } catch {
      const t = document.createElement('textarea'); t.value = n; t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); b.focus();
    }
    toast.textContent = ok ? `${n} 복사했습니다` : `복사하지 못했습니다. ${n}`;
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2000);
  });

  /* ---------- 스크롤 연동: 첫 화면이 물러나고 사진은 천천히 움직인다 ---------- */
  const heroIn = $('#heroIn'), photos = $$('.photo'), video = $('.water video'), water = $('#water');
  let tick = false, filled = false;
  const frame = () => {
    tick = false;
    const vh = innerHeight, y = Math.min(scrollY / vh, 1);
    if (!reduce) {
      if (heroIn) heroIn.style.transform = y ? `translateY(${-y * 90}px) scale(${1 - y * .08})` : '';
      photos.forEach(p => { const r = p.getBoundingClientRect(); p.style.setProperty('--p', Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height))).toFixed(3)); });
    }
    if (video && filled) { if (y >= 1) video.pause(); else if (video.paused) video.play().catch(() => {}); }
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();

  /* ---------- 로고가 자리 잡은 뒤 실제 파도 영상이 아래에서 차오른다 ---------- */
  if (water && !reduce) {
    const T = 3000, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const fill = () => {
      let t0;
      const step = now => {
        t0 ??= now; const t = now - t0, k = Math.min(t / T, 1);
        if (k >= 1) { water.style.clipPath = 'none'; filled = true; return; }
        const lv = 118 - 136 * ease(k), amp = 13 * Math.sin(Math.PI * Math.min(k * 1.1, 1)) + 2;
        let d = '';
        for (let x = 0; x <= 100; x += 2) d += `${x}% ${(lv + amp * Math.sin(x * .085 - t * .0046) + amp * .45 * Math.sin(x * .21 + t * .0033)).toFixed(2)}%,`;
        water.style.clipPath = `polygon(${d}100% 120%,0 120%)`;
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    /* 자동 재생이 막히면 그라데이션 로고를 그대로 둔다 */
    setTimeout(() => video.play().then(fill).catch(() => {}), 2000);
  }
})();
