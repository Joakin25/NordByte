/* ===== ESTADO GLOBAL ===== */
let currentCategory = 'todos';
let currentPage = 1;
let allArticles = [];
let isLoading = false;

/* ===== BUSCA ===== */
let searchQuery = '';
let searchDebounceTimer = null;

function toggleSearch() {
  const wrap = document.getElementById('search-input-wrap');
  const btn  = document.getElementById('search-toggle-btn');
  const inp  = document.getElementById('search-input');

  const isOpen = !wrap.classList.contains('hidden');
  if (isOpen) {
    clearSearch();
    wrap.classList.add('hidden');
    btn.classList.remove('active');
  } else {
    wrap.classList.remove('hidden');
    btn.classList.add('active');
    setTimeout(() => inp.focus(), 50);
  }
}

function onSearchInput(value) {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    searchQuery = value.trim().toLowerCase();
    renderGrid();
  }, 220);
}

function onSearchKeydown(e) {
  if (e.key === 'Escape') {
    clearSearch();
    document.getElementById('search-input-wrap').classList.add('hidden');
    document.getElementById('search-toggle-btn').classList.remove('active');
  }
}

function clearSearch() {
  searchQuery = '';
  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  renderGrid();
}

function getFilteredArticles() {
  if (!searchQuery) return allArticles;
  return allArticles.filter(a => {
    const hay = ((a.title || '') + ' ' + (a.description || '') + ' ' + (a.source || '')).toLowerCase();
    return hay.includes(searchQuery);
  });
}

/* ===== TEMA ===== */
function selectTheme(theme) {
  localStorage.setItem('nb-theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('welcome-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  init();
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('nb-theme', next);
}

/* ===== INICIALIZAÇÃO ===== */
function init() {
  loadNews();
}

document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('nb-theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
    document.getElementById('welcome-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    init();
  }
});

/* ===== CATEGORIA ===== */
function setCategory(cat) {
  if (cat === currentCategory && !searchQuery) return;
  currentCategory = cat;
  currentPage = 1;
  allArticles = [];
  searchQuery = '';

  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';

  document.querySelectorAll('.cat-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });

  const titles = {
    todos: 'Últimas Notícias',
    tecnologia: 'Tecnologia',
    ia: 'Inteligência Artificial',
    jogos: 'Jogos',
    sistemas: 'Sistemas & Software',
    gadgets: 'Gadgets & Hardware',
  };
  document.getElementById('section-title').textContent = titles[cat] || 'Notícias';

  document.getElementById('news-grid').innerHTML = skeletons(6);
  loadNews();
}

function goHome() {
  setCategory('todos');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ===== FETCH NOTÍCIAS ===== */
async function loadNews() {
  if (isLoading) return;
  isLoading = true;

  const btn = document.getElementById('load-more-btn');
  if (btn) btn.disabled = true;

  try {
    const res = await fetch(`/api/news?category=${currentCategory}&page=${currentPage}`);
    const data = await res.json();

    if (!data.ok) throw new Error(data.error || 'Erro desconhecido');

    const newArticles = data.articles || [];
    allArticles = currentPage === 1 ? newArticles : [...allArticles, ...newArticles];

    renderGrid();
    updateTicker(newArticles.slice(0, 8));
    updateCount(data.total || allArticles.length);

    if (btn) btn.disabled = newArticles.length < 10;
  } catch (err) {
    console.error('Erro ao carregar notícias:', err);
    if (currentPage === 1) {
      document.getElementById('news-grid').innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--text-3);">
          <div style="font-size:2rem; margin-bottom:0.5rem;">⚠</div>
          <p>Não foi possível carregar as notícias.</p>
          <p style="font-size:0.8rem; margin-top:0.5rem;">Verifique sua conexão e as chaves de API no .env</p>
        </div>`;
    }
  } finally {
    isLoading = false;
    if (btn) btn.disabled = false;
  }
}

function loadMore() {
  currentPage++;
  loadNews();
}

/* ===== RENDER GRID ===== */
function renderGrid() {
  const grid = document.getElementById('news-grid');
  const filtered = getFilteredArticles();

  // Banner de resultados de busca
  let searchBar = document.getElementById('search-results-bar');
  if (searchQuery) {
    if (!searchBar) {
      searchBar = document.createElement('div');
      searchBar.id = 'search-results-bar';
      searchBar.className = 'search-results-bar';
      grid.parentElement.insertBefore(searchBar, grid);
    }
    searchBar.innerHTML = `
      <span>🔍 <strong>${filtered.length}</strong> resultado${filtered.length !== 1 ? 's' : ''} para "<strong>${escHtml(searchQuery)}</strong>"</span>
      <button class="srb-clear" onclick="clearSearch()">Limpar</button>`;
  } else if (searchBar) {
    searchBar.remove();
  }

  if (filtered.length === 0 && searchQuery) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:3rem; color:var(--text-3);">
        <div style="font-size:2rem; margin-bottom:0.5rem;">🔍</div>
        <p>Nenhuma notícia encontrada para "<strong style="color:var(--text-2)">${escHtml(searchQuery)}</strong>"</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map((a, i) => {
    // Índice real no allArticles para verificação e modal
    const realIdx = allArticles.indexOf(a);
    return `<div class="col-12 col-sm-6 col-lg-4">${cardHTML(a, realIdx, searchQuery)}</div>`;
  }).join('');

  setTimeout(() => verifyVisibleCards(), 500);
}

/* ===== DESTAQUE DE BUSCA ===== */
function highlightText(text, query) {
  if (!query || !text) return escHtml(text);
  const escaped = escHtml(text);
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(new RegExp(`(${escapedQuery})`, 'gi'),
    '<mark style="background:color-mix(in srgb,var(--accent) 25%,transparent);color:inherit;border-radius:2px;padding:0 1px">$1</mark>');
}

/* ===== CARD HTML ===== */
function cardHTML(article, index, query = '') {
  const time = formatTime(article.publishedAt);
  const img = article.image
    ? `<img class="card-image" src="${escHtml(article.image)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'card-image-placeholder\\'>${getCatEmoji(article.category)}</div>'" />`
    : `<div class="card-image-placeholder">${getCatEmoji(article.category)}</div>`;

  const titleHtml  = query ? highlightText(article.title, query) : escHtml(article.title);
  const descHtml   = query ? highlightText(article.description, query) : escHtml(article.description);

  return `
    <article class="card" onclick="openModal(${index})" role="button" tabindex="0" onkeydown="if(event.key==='Enter')openModal(${index})">
      ${img}
      <div class="card-body">
        <div class="card-meta">
          <span class="card-source">${escHtml(article.source)}</span>
          <span class="card-time">${time}</span>
          <span class="card-cat-tag">${catLabel(article.category)}</span>
        </div>
        <h3 class="card-title">${titleHtml}</h3>
        ${article.description ? `<p class="card-desc">${descHtml}</p>` : ''}
        <div class="card-footer">
          <span class="verify-badge loading" id="badge-${index}">
            <span class="spinner"></span> Verificando...
          </span>
          <span class="card-read">Ler mais →</span>
        </div>
      </div>
    </article>`;
}

/* ===== VERIFICAÇÃO EM LOTES ===== */
async function verifyVisibleCards() {
  const cards = document.querySelectorAll('.card');
  const BATCH = 3;

  for (let i = 0; i < cards.length; i += BATCH) {
    const batch = Array.from(cards).slice(i, i + BATCH);
    await Promise.all(batch.map(async (card, bi) => {
      // Pega o índice real pelo onclick do card
      const onclickStr = card.getAttribute('onclick') || '';
      const match = onclickStr.match(/openModal\((\d+)\)/);
      const idx = match ? parseInt(match[1]) : -1;
      if (idx < 0 || idx >= allArticles.length) return;

      const article = allArticles[idx];
      const badge = document.getElementById(`badge-${idx}`);
      if (!badge) return;

      try {
        const res = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: article.title, description: article.description, url: article.url }),
        });
        const data = await res.json();
        if (!data.ok) return;

        badge.className = `verify-badge ${data.color || 'uncertain'}`;
        badge.innerHTML = `<span class="verify-icon">${data.icon || '?'}</span> ${data.label}`;
        allArticles[idx]._verify = data;
      } catch {
        badge.className = 'verify-badge uncertain';
        badge.innerHTML = '? Incerto';
      }
    }));

    await sleep(800);
  }
}

/* ===== COMPARTILHAMENTO ===== */
function shareRow(article) {
  const url = article.url || location.href;
  const title = article.title || 'NordByte';
  const text  = `${title} — via NordByte`;

  // Botão "Copiar link"
  const copyBtn = `<button class="share-btn copy-btn" id="share-copy-btn" onclick="copyArticleLink('${escHtml(url)}')">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
    Copiar link
  </button>`;

  // Botão WhatsApp
  const waUrl = `https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}`;
  const waBtn = `<a class="share-btn" href="${waUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.374 0 0 5.373 0 12c0 2.117.549 4.099 1.508 5.824L0 24l6.336-1.48A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.817 9.817 0 0 1-5.006-1.37l-.36-.214-3.76.877.908-3.648-.235-.374A9.782 9.782 0 0 1 2.182 12C2.182 6.58 6.58 2.182 12 2.182S21.818 6.58 21.818 12 17.42 21.818 12 21.818z"/></svg>
    WhatsApp
  </a>`;

  // Botão X/Twitter
  const twUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const twBtn = `<a class="share-btn" href="${twUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
    X
  </a>`;

  // Web Share API (mobile)
  const nativeBtn = navigator.share
    ? `<button class="share-btn" onclick="nativeShare('${escHtml(title)}','${escHtml(url)}')">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        Compartilhar
      </button>` : '';

  return `
    <div class="share-row">
      <span class="share-label">Compartilhar</span>
      ${copyBtn}
      ${waBtn}
      ${twBtn}
      ${nativeBtn}
    </div>`;
}

function copyArticleLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    const btn = document.getElementById('share-copy-btn');
    if (!btn) return;
    btn.classList.add('copied');
    btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Copiado!`;
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copiar link`;
    }, 2200);
  }).catch(() => {
    // Fallback para navegadores mais antigos
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

async function nativeShare(title, url) {
  try {
    await navigator.share({ title, url, text: `${title} — via NordByte` });
  } catch (e) {
    // usuário cancelou, ignora
  }
}

/* ===== MODAL ===== */
function openModal(index) {
  const a = allArticles[index];
  if (!a) return;

  const overlay = document.getElementById('modal-overlay');
  const body    = document.getElementById('modal-body');

  const img = a.image
    ? `<img class="modal-image" src="${escHtml(a.image)}" alt="" onerror="this.remove()" />`
    : '';

  const verify = a._verify;
  const verifyBox = verify
    ? `
      <div class="verify-box">
        <div class="verify-box-header">
          <span class="verify-box-title">Verificação IA</span>
          <span class="verify-badge ${verify.color}">
            <span class="verify-icon">${verify.icon}</span> ${verify.label}
          </span>
        </div>
        <div class="verify-confidence">
          <span class="confidence-label">Confiança: ${verify.confidence}%</span>
          <div class="confidence-bar-wrap">
            <div class="confidence-bar ${verify.color}" style="width:${verify.confidence}%"></div>
          </div>
        </div>
        <p class="verify-explanation">${escHtml(verify.explanation || '')}</p>
      </div>`
    : `
      <div class="verify-box">
        <div class="verify-box-header">
          <span class="verify-box-title">Verificação IA</span>
        </div>
        <div class="verify-loading-text">
          <div class="spinner"></div> Analisando com IA...
        </div>
      </div>`;

  body.innerHTML = `
    ${img}
    <div class="modal-meta">
      <span class="modal-source">${escHtml(a.source)}</span>
      <span class="modal-time">${formatTime(a.publishedAt)}</span>
      <span class="card-cat-tag">${catLabel(a.category)}</span>
    </div>
    <h2 class="modal-title">${escHtml(a.title)}</h2>
    ${a.description ? `<p class="modal-desc">${escHtml(a.description)}</p>` : ''}
    ${verifyBox}
    ${shareRow(a)}
    <div class="modal-actions">
      <a class="btn-primary" href="${escHtml(a.url)}" target="_blank" rel="noopener">
        Ler notícia completa ↗
      </a>
      <button class="btn-secondary" onclick="closeModal()">Fechar</button>
    </div>`;

  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  if (!verify) {
    verifyInModal(index, a);
  }
}

async function verifyInModal(index, article) {
  try {
    const res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: article.title, description: article.description, url: article.url }),
    });
    const data = await res.json();
    if (!data.ok) return;

    allArticles[index]._verify = data;

    const verifyBox = document.querySelector('#modal-body .verify-box');
    if (!verifyBox) return;

    verifyBox.innerHTML = `
      <div class="verify-box-header">
        <span class="verify-box-title">Verificação IA</span>
        <span class="verify-badge ${data.color}">
          <span class="verify-icon">${data.icon}</span> ${data.label}
        </span>
      </div>
      <div class="verify-confidence">
        <span class="confidence-label">Confiança: ${data.confidence}%</span>
        <div class="confidence-bar-wrap">
          <div class="confidence-bar ${data.color}" style="width:${data.confidence}%"></div>
        </div>
      </div>
      <p class="verify-explanation">${escHtml(data.explanation || '')}</p>`;

    const badge = document.getElementById(`badge-${index}`);
    if (badge) {
      badge.className = `verify-badge ${data.color}`;
      badge.innerHTML = `<span class="verify-icon">${data.icon}</span> ${data.label}`;
    }
  } catch (err) {
    console.error('Erro na verificação modal:', err);
  }
}

function closeModal(event) {
  if (event && event.target !== document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ===== TICKER ===== */
function updateTicker(articles) {
  if (!articles || !articles.length) return;
  const track = document.getElementById('ticker-track');
  const items = [...articles, ...articles];
  track.innerHTML = items.map(a => `<span class="ticker-item">${escHtml(a.title)}</span>`).join('');
}

/* ===== UTILITÁRIOS ===== */
function updateCount(total) {
  const el = document.getElementById('news-count');
  if (el) el.textContent = `${total} notícias`;
}

function skeletons(n) {
  return Array(n).fill('<div class="col-12 col-sm-6 col-lg-4"><div class="card skeleton"></div></div>').join('');
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}min atrás`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h atrás`;
    const days = Math.floor(hrs / 24);
    return `${days}d atrás`;
  } catch { return ''; }
}

function catLabel(cat) {
  const map = { tecnologia: 'Tech', jogos: 'Games', sistemas: 'OS', gadgets: 'Gadgets', ia: 'IA' };
  return map[cat] || cat || '';
}

function getCatEmoji(cat) {
  const map = { tecnologia: '💻', jogos: '🎮', sistemas: '🖥️', gadgets: '📱', ia: '🤖' };
  return map[cat] || '📰';
}

/* ===== TRADUÇÃO ===== */
function setGTLangCookie(lang) {
  const value = lang === 'pt' ? '' : `/pt/${lang}`;
  const host = location.hostname;
  document.cookie = `googtrans=${value};path=/`;
  document.cookie = `googtrans=${value};path=/;domain=${host}`;
  if (host.split('.').length > 1) {
    const root = '.' + host.split('.').slice(-2).join('.');
    document.cookie = `googtrans=${value};path=/;domain=${root}`;
  }
}

function changeLanguage(lang) {
  localStorage.setItem('nb-lang', lang);
  setGTLangCookie(lang);
  location.reload();
}

function applySavedLanguage() {
  const saved = localStorage.getItem('nb-lang') || 'pt';
  const sel = document.getElementById('lang-select');
  if (sel) sel.value = saved;
  setGTLangCookie(saved);
}

document.addEventListener('DOMContentLoaded', applySavedLanguage);
