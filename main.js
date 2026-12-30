(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = $('#header');

  /* ---------- 아래에서 위로 살짝 떠오르기 ---------- */
  const io = new IntersectionObserver(es => {
    let n = 0;
    es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.style.setProperty('--d', Math.min(n++ * .1, .4) + 's');
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -7% 0px' });
  $$('.rise').forEach(el => io.observe(el));

  /* ---------- 메뉴를 누르면 해당 위치로 이동 ---------- */
  const go = (hash, smooth) => {
    const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el || el.id === 'main') return false;
    scrollTo({ top: el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - header.offsetHeight, behavior: smooth && !reduce ? 'smooth' : 'instant' });
    return true;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.dataset.go) pick($(`#signs [data-svc="${a.dataset.go}"]`));
    if (go(a.getAttribute('href'), true)) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); menu(false); }
  });
  if (location.hash) addEventListener('load', () => setTimeout(() => go(location.hash), 60));

  const mb = $('.menu-btn');
  function menu(o) { header.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기'); }
  mb.addEventListener('click', () => menu(!header.classList.contains('open')));
  addEventListener('keydown', e => e.key === 'Escape' && menu(false));

  /* ---------- 서비스 카드: 마우스를 올린 카드가 밝고 넓어진다 ---------- */
  const cards = $$('.card');
  cards.forEach(c => ['pointerenter', 'focus'].forEach(t => c.addEventListener(t, e => {
    if (e.pointerType === 'touch' || stacked.matches) return;
    cards.forEach(x => x.classList.toggle('on', x === c));
  })));

  /* 모바일: 누르지 않아도 두 카드가 번갈아 커지고 밝아진다 */
  const stacked = matchMedia('(max-width:860px)'); let seen = false;
  new IntersectionObserver(es => { seen = es[0].isIntersecting; }, { threshold: .25 }).observe($('.cards'));
  if (!reduce) setInterval(() => {
    if (stacked.matches && seen && !document.hidden) cards.forEach(c => c.classList.toggle('on'));
  }, 2600);

  /* ---------- 첫 화면 글자 속 물 영상: 재생이 시작되면 나타나고, 막히면 그라데이션 글자로 남는다 ---------- */
  const water = $('.water'), video = $('.water video');
  if (reduce) video.remove();
  else {
    const show = () => water.classList.add('on');
    if (video.currentTime > 0 && !video.paused) show(); else video.addEventListener('playing', show, { once: true });
    new IntersectionObserver(es => { if (es[0].isIntersecting) video.play().catch(() => {}); else video.pause(); }).observe($('.hero'));
  }

  /* ---------- 증상 찾기 ---------- */
  const signs = $('#signs'), result = $('#result'), narrow = matchMedia('(max-width:700px)');
  /* 긴급 ↔ 예약이 바뀔 때만 카드가 좌우로 돌아 뒷장이 나온다 */
  let side = 'u', turning = null;
  const swap = () => $$('.panel', result).forEach(p => { p.hidden = p.dataset.panel !== side; });
  function flip(to) {
    if (to === side) return;
    side = to;
    if (reduce) return swap();
    if (turning) return; /* 도는 중에 다시 누르면 마지막에 고른 쪽이 나온다 */
    const dir = to === 'c' ? 1 : -1, face = (deg, s) => ({ transform: `perspective(1800px) rotateY(${deg * dir}deg) scale(${s})` });
    turning = result.animate([face(0, 1), face(90, .94)], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    turning.onfinish = () => {
      swap(); const shown = side, first = turning;
      turning = result.animate([face(-90, .94), face(0, 1)], { duration: 480, easing: 'cubic-bezier(.15,.6,.3,1)' });
      first.cancel();
      turning.onfinish = () => { turning = null; if (side !== shown) { const next = side; side = shown; flip(next); } };
    };
  }
  function pick(b, jump) {
    $$('button', signs).forEach(x => x.setAttribute('aria-pressed', x === b));
    flip(b.dataset.svc);
    /* 모바일에서 결과가 화면 위로 가려져 있으면 보이게 올려 준다 */
    const top = result.getBoundingClientRect().top - header.offsetHeight - 12;
    if (jump && narrow.matches && top < 0) scrollBy({ top, behavior: reduce ? 'instant' : 'smooth' });
  }
  signs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b, true); });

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
  addEventListener('touchstart', () => {}, { passive: true }); /* 아이폰에서 누르는 순간의 색 변화 */
})();
