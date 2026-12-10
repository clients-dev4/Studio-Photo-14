/* Studio Photo — interactions (sans dépendance) */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- En-tête : fixé et blanc au défilement ---------- */
  const header = $('.site-header');
  const spacer = $('.header-spacer');
  if (header) {
    const threshold = header.classList.contains('site-header--overlay') ? 250 : 150;
    let sticky = false;
    const onScroll = () => {
      const should = window.scrollY > threshold;
      if (should === sticky) return;
      sticky = should;
      header.classList.toggle('is-sticky', should);
      if (spacer && !header.classList.contains('site-header--overlay')) spacer.hidden = !should;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Menu mobile ---------- */
  const menu = $('.mobile-menu');
  const backdrop = $('.menu-backdrop');
  const burger = $('.burger');
  const setMenu = open => {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    if (open) $('.mobile-menu__close', menu).focus();
    else burger.focus({ preventScroll: true });
  };
  if (burger) {
    burger.addEventListener('click', () => setMenu(true));
    $('.mobile-menu__close').addEventListener('click', () => setMenu(false));
    backdrop.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });
  }

  /* ---------- Accordéon « Ce que nous proposons » ---------- */
  $$('[data-offer]').forEach(block => {
    const items = $$('.offer__item', block);
    const imgs = $$('.offer__media img', block);
    const texts = $$('.offer__desc p', block);
    items.forEach((item, i) => {
      $('button', item).addEventListener('click', () => {
        [items, imgs, texts].forEach(group => group.forEach((el, j) => el.classList.toggle('is-active', j === i)));
        items.forEach((el, j) => $('button', el).setAttribute('aria-expanded', String(j === i)));
      });
    });
  });

  /* ---------- Témoignages ---------- */
  $$('[data-tslider]').forEach(slider => {
    const slides = $$('.tslide', slider);
    let index = 0;
    const show = i => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, j) => { s.classList.toggle('is-active', j === index); s.setAttribute('aria-hidden', String(j !== index)); });
    };
    $('.tslider__nav--prev', slider).addEventListener('click', () => show(index - 1));
    $('.tslider__nav--next', slider).addEventListener('click', () => show(index + 1));
    let timer = setInterval(() => show(index + 1), 7000);
    slider.addEventListener('mouseenter', () => clearInterval(timer));
    slider.addEventListener('mouseleave', () => { clearInterval(timer); timer = setInterval(() => show(index + 1), 7000); });
    show(0);
  });

  /* ---------- Carrousel du blog (accueil) ---------- */
  $$('[data-bslider]').forEach(slider => {
    const track = $('.bslider__track', slider);
    const cards = $$('.bcard', track);
    const dotsBox = $('.dots', slider.parentElement);
    let index = 0;
    const perView = () => (window.innerWidth < 768 ? 1 : window.innerWidth < 992 ? 2 : 4);
    const maxIndex = () => Math.max(0, cards.length - perView());
    const dots = cards.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = i + 1;
      b.setAttribute('aria-label', 'Article ' + (i + 1));
      b.addEventListener('click', () => go(i));
      dotsBox.appendChild(b);
      return b;
    });
    const go = i => {
      index = Math.min(Math.max(i, 0), cards.length - 1);
      const shift = Math.min(index, maxIndex());
      const step = cards[0].getBoundingClientRect().width + 30;
      track.style.transform = `translateX(${-shift * step}px)`;
      dots.forEach((d, j) => d.classList.toggle('is-active', j === index));
    };
    window.addEventListener('resize', () => go(index));
    // glisser au doigt / à la souris
    let startX = null;
    track.addEventListener('pointerdown', e => { startX = e.clientX; });
    window.addEventListener('pointerup', e => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    });
    track.addEventListener('dragstart', e => e.preventDefault());
    go(0);
  });

  /* ---------- Visionneuse d'images ---------- */
  const groups = {};
  $$('[data-lightbox]').forEach(a => (groups[a.dataset.lightbox] = groups[a.dataset.lightbox] || []).push(a));
  if (Object.keys(groups).length) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Visionneuse');
    box.innerHTML = '<span class="lightbox__count"></span><img alt=""><button class="lightbox__close" type="button">Fermer ✕</button><button class="lightbox__prev" type="button">Prev.</button><button class="lightbox__next" type="button">Next.</button>';
    document.body.appendChild(box);
    const img = $('img', box);
    let list = [], pos = 0, opener = null;
    const render = () => {
      img.src = list[pos].href;
      img.alt = list[pos].dataset.caption || '';
      $('.lightbox__count', box).textContent = `${String(pos + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    };
    const open = (a) => { opener = a; list = groups[a.dataset.lightbox]; pos = list.indexOf(a); render(); box.classList.add('is-open'); document.body.classList.add('menu-open'); $('.lightbox__close', box).focus(); };
    const close = () => { box.classList.remove('is-open'); document.body.classList.remove('menu-open'); if (opener) opener.focus(); };
    const step = d => { pos = (pos + d + list.length) % list.length; render(); };
    Object.values(groups).flat().forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(a); }));
    $('.lightbox__close', box).addEventListener('click', close);
    $('.lightbox__prev', box).addEventListener('click', () => step(-1));
    $('.lightbox__next', box).addEventListener('click', () => step(1));
    box.addEventListener('click', e => { if (e.target === box) close(); });
    document.addEventListener('keydown', e => {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ---------- Apparition au défilement ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- Blog : recherche, catégories, maçonnerie ---------- */
  const grid = $('.post-grid');
  if (grid) {
    const params = new URLSearchParams(location.search);
    const query = (params.get('s') || '').trim();
    const cat = (params.get('cat') || '').trim();
    const cards = $$('.post-card', grid);
    if (query || cat) {
      const q = query.toLowerCase();
      let shown = 0;
      cards.forEach(card => {
        const hit = (!q || card.textContent.toLowerCase().includes(q)) && (!cat || card.dataset.cats.split(' ').includes(cat));
        card.hidden = !hit;
        if (hit) shown++;
      });
      grid.classList.add('is-filtered');
      $$('.search input').forEach(i => (i.value = query));
      const label = query ? `« ${query} »` : `la catégorie « ${cat.replace(/-/g, ' ')} »`;
      const note = document.createElement('p');
      note.className = 'search-result';
      note.innerHTML = `${shown ? shown + ' article(s) pour ' : 'Aucun article pour '}${label.replace(/</g, '&lt;')} · <a href="https://studio-photo-91.fr/studio-de-photographie.html">tout afficher</a>`;
      grid.before(note);
      const pag = $('.pagination');
      if (pag) pag.closest('nav').hidden = true;
    }
    // chaque carte rejoint la colonne la plus courte (comme une grille isotope)
    let cols = 0;
    const layout = () => {
      const n = window.innerWidth < 768 ? 1 : 2;
      if (n === cols) return;
      cols = n;
      const visible = cards.filter(c => !c.hidden && !(c.dataset.page && !grid.classList.contains('is-filtered')));
      grid.innerHTML = '';
      grid.classList.add('is-masonry');
      grid.style.setProperty('--cols', n);
      const columns = Array.from({ length: n }, () => grid.appendChild(Object.assign(document.createElement('div'), { className: 'post-grid__col' })));
      visible.forEach(card => columns.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a)).appendChild(card));
    };
    layout();
    window.addEventListener('resize', layout);
  }

  /* ---------- Formulaire de contact : ouverture de la messagerie ---------- */
  $$('form[data-mailto]').forEach(form => {
    const note = $('.form__note', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const subject = d.get('objet') || 'Demande de contact';
      const body = `Nom : ${d.get('nom')}\nE-mail : ${d.get('email')}\nTéléphone : ${d.get('telephone') || '-'}\n\n${d.get('message')}`;
      window.location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (note) note.textContent = 'Votre messagerie s’ouvre avec le message prêt à envoyer.';
    });
  });
})();
