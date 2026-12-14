// ============================================================
// script.js - ПОЛНАЯ ВЕРСИЯ С ЗАГРУЗКОЙ С GITHUB PAGES
// ============================================================

// ===== КОНФИГУРАЦИЯ =====
const CONFIG = {
  CACHE_TTL: 24 * 60 * 60 * 1000,
  ITEMS_PER_PAGE: 12,        // ← стало 12
  RECENT_COUNT: 4,
  MAX_ZOOM: 3,
  ZOOM_STEP: 0.3,
  DEBOUNCE_DELAY: 300
};

// ===== БАЗОВЫЙ URL ДЛЯ GITHUB PAGES =====
const BASE_URL = 'https://manspo.github.io';

// ===== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ =====
let manufacturerOrder = [];
let manufacturersData = {};

// ===== УПРАВЛЕНИЕ ЗАГРУЗКОЙ =====

function showLoadingScreen() {
    const overlay = document.getElementById('loadingOverlay');
    const content = document.getElementById('mainContent');
    
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.style.opacity = '1';
    }
    if (content) {
        content.classList.add('loading');
        content.classList.remove('loaded');
    }
}

function showErrorScreen(message) {
    const overlay = document.getElementById('loadingOverlay');
    const content = document.getElementById('mainContent');
    const status = document.getElementById('loadingStatus');
    
    if (status) {
        status.innerHTML = '😕 ' + (message || 'Не удалось загрузить данные');
        status.style.background = 'rgba(239, 68, 68, 0.9)';
        status.style.color = 'white';
    }
    
    const existingBtn = document.querySelector('#loadingOverlay .retry-btn');
    if (!existingBtn) {
        const btn = document.createElement('button');
        btn.className = 'retry-btn';
        btn.textContent = '🔄 Повторить';
        btn.style.cssText = `
            padding: 12px 32px;
            background: var(--primary);
            color: white;
            border: none;
            border-radius: 30px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            pointer-events: all;
            transition: transform 0.2s;
        `;
        btn.onmouseover = () => btn.style.transform = 'scale(1.05)';
        btn.onmouseout = () => btn.style.transform = 'scale(1)';
        btn.onclick = retryLoadData;
        document.getElementById('loadingOverlay').appendChild(btn);
    }
}

function showContent() {
    const overlay = document.getElementById('loadingOverlay');
    const content = document.getElementById('mainContent');
    
    if (overlay) {
        overlay.classList.add('hidden');
        overlay.style.opacity = '0';
    }
    if (content) {
        content.classList.remove('loading');
        content.classList.add('loaded');
    }
}

function updateProgress(percent, text) {
    const bar = document.getElementById('progressBar');
    const textEl = document.getElementById('progressText');
    const status = document.getElementById('loadingStatus');
    
    if (bar) bar.style.width = Math.min(100, Math.max(0, percent)) + '%';
    if (textEl) textEl.textContent = text || '';
    if (status && percent < 100) {
        status.textContent = 'Загрузка данных...';
        status.style.background = 'rgba(255,255,255,0.85)';
        status.style.color = 'var(--text)';
    } else if (status && percent >= 100) {
        status.textContent = '✅ Готово!';
        status.style.background = 'rgba(34, 197, 94, 0.9)';
        status.style.color = 'white';
    }
}

async function retryLoadData() {
    const btn = document.querySelector('#loadingOverlay .retry-btn');
    if (btn) btn.remove();
    
    const status = document.getElementById('loadingStatus');
    if (status) {
        status.textContent = 'Повторная попытка...';
        status.style.background = 'rgba(255,255,255,0.85)';
        status.style.color = 'var(--text)';
    }
    
    showLoadingScreen();
    updateProgress(0, 'Повторная попытка...');
    
    try {
        await initHome();
        updateProgress(100, 'Готово!');
        setTimeout(showContent, 400);
    } catch (error) {
        showErrorScreen('Не удалось загрузить данные. Проверьте интернет.');
    }
}

// ===== УТИЛИТЫ =====

function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;'
  };
  return String(text).replace(/[&<>"'/`]/g, m => map[m] || m);
}


// ===== ОБЩАЯ ФУНКЦИЯ ПРОВЕРКИ ДЕФОЛТНОГО ИМЕНИ =====
// Используется в createItemsList() и в лайтбоксе
function isDefaultName(item, type) {
    if (!item) return true;
    const currentLang = localStorage.getItem('lang') || 'ru';
    const checkName = String(
      (currentLang === 'en')
        ? (item.name_en || item.name || '')
        : (item.name || '')
    ).trim();
    if (!checkName) return true;

    const patterns = {
        figure: [/^Фигурка\s+\d+$/i, /^Figure\s+\d+$/i],
        extra:  [/^Доп\s+\d+$/i,     /^Extra\s+\d+$/i],
        variant:[/^Вариант\s+\d+$/i, /^Variant\s+\d+$/i],
        insert: [/^Вкладыш\s+\d+$/i, /^Insert\s+\d+$/i],
        other:  [/^Прочее\s+\d+$/i,  /^Other\s+\d+$/i]
    };
    const p = patterns[type] || patterns.figure;
    return p.some(re => re.test(checkName));
}

function debounce(fn, delay = CONFIG.DEBOUNCE_DELAY) {
  let timer = null;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function showError(message) {
  const toast = document.getElementById('errorToast');
  if (toast) {
    toast.textContent = message;
    toast.style.display = 'block';
    toast.style.background = '#ef4444';
    setTimeout(() => { toast.style.display = 'none'; }, 5000);
  } else {
    const newToast = document.createElement('div');
    newToast.id = 'errorToast';
    newToast.style.cssText = `
      position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
      background: #ef4444; color: white; padding: 12px 24px;
      border-radius: 30px; z-index: 1001; font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      max-width: 90%; text-align: center;
    `;
    newToast.textContent = message;
    document.body.appendChild(newToast);
    setTimeout(() => { newToast.remove(); }, 5000);
  }
}

function showSuccess(message) {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
    background: #22c55e; color: white; padding: 12px 24px;
    border-radius: 30px; z-index: 1001; font-size: 14px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    max-width: 90%; text-align: center;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3000);
}

// ===== ЗАПРЕТ КОНТЕКСТНОГО МЕНЮ И DRAG-DROP =====
document.addEventListener('contextmenu', function(e) {
  if (e.target.tagName === 'IMG') {
    e.preventDefault();
    return false;
  }
});

document.addEventListener('dragstart', function(e) {
  if (e.target.tagName === 'IMG') {
    e.preventDefault();
    return false;
  }
});

// ===== СОЗДАНИЕ ПУСТОГО ИЗОБРАЖЕНИЯ (FALLBACK) =====
function createEmptyImage() {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, 200, 200);
    ctx.fillStyle = '#999';
    ctx.font = '40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🖼️', 100, 100);
    
    const img = new Image();
    img.src = canvas.toDataURL();
    return img;
}

// ===== DATA LOADING =====

let seriesCache = {};
let seriesManufacturerMap = {};
let allSeriesData = null;
let isLoadingData = false;

async function loadData() {
    if (isLoadingData) {
        return new Promise((resolve) => {
            const check = setInterval(() => {
                if (!isLoadingData && window.seriesIndex) {
                    clearInterval(check);
                    resolve(window.seriesIndex);
                }
            }, 50);
        });
    }
    
    if (window.seriesIndex) {
        return window.seriesIndex;
    }
    
    isLoadingData = true;
    
    try {
        console.log('🔍 Загрузка данных с:', `${BASE_URL}/data/index.json`);
        const res = await fetch(`${BASE_URL}/data/index.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const index = await res.json();
        index.forEach(s => { seriesManufacturerMap[s.id] = s.manufacturer; });
        window.seriesIndex = index;
        isLoadingData = false;
        return index;
    } catch (error) {
        isLoadingData = false;
        console.error('Ошибка загрузки индекса:', error);
        showError('Не удалось загрузить каталог. Проверьте соединение.');
        return [];
    }
}

async function loadSeriesById(id) {
    if (seriesCache[id]) return seriesCache[id];
    
    if (!window.seriesIndex) {
        await loadData();
    }
    
    const manufacturer = seriesManufacturerMap[id];
    if (!manufacturer) {
        console.error(`❌ Серия "${id}" не найдена в индексе`);
        return null;
    }
    
    try {
        const res = await fetch(`${BASE_URL}/data/series/${manufacturer}/${id}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        
        const series = await res.json();
        if (!series || !series.id) throw new Error(`Серия ${id} не найдена`);
        
        seriesCache[id] = series;
        return series;
    } catch (error) {
        console.error('Ошибка загрузки серии:', error);
        showError(`Не удалось загрузить серию ${id}`);
        return null;
    }
}

async function loadAllSeries() {
  try {
    const index = await loadData();
    const allSeries = [];
    
    for (const item of index) {
      try {
        const manufacturer = item.manufacturer;
        const res = await fetch(`${BASE_URL}/data/series/${manufacturer}/${item.id}.json`);
        if (!res.ok) continue;
        const data = await res.json();
        allSeries.push(data);
        seriesCache[data.id] = data;
      } catch (e) {
        console.error('Ошибка загрузки серии:', item.id, e);
      }
    }
    
    return allSeries;
  } catch (error) {
    console.error('Ошибка загрузки всех серий:', error);
    showError('Не удалось загрузить все серии');
    return [];
  }
}

// ===== ЗАГРУЗКА ПРОИЗВОДИТЕЛЕЙ =====
async function loadManufacturers() {
  try {
    const res = await fetch(`${BASE_URL}/data/manufacturers.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    const data = await res.json();
    manufacturersData = data;
    manufacturerOrder = Object.keys(data);
    window.manufacturers = data;
    return data;
  } catch (error) {
    console.error('Ошибка загрузки производителей:', error);
    const fallback = {
      'kinder': { ru: 'Киндер', en: 'Kinder' },
      'nestle': { ru: 'Нестле', en: 'Nestle' },
      'landrin': { ru: 'Ландрин', en: 'Landrin' }
    };
    manufacturersData = fallback;
    manufacturerOrder = Object.keys(fallback);
    window.manufacturers = fallback;
    return fallback;
  }
}

// ===== ОПРЕДЕЛЕНИЕ ПАПКИ ПРОИЗВОДИТЕЛЯ =====
function getManufacturerFolder(m) {
  // Используем ключ производителя как имя папки
  return m || 'other';
}

async function loadSocialLinks() {
  try {
    const res = await fetch(`${BASE_URL}/data/social.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(error) {
    console.error('Ошибка загрузки социальных ссылок:', error);
    return [];
  }
}

async function loadAllDataWithCache(forceReload = false) {
  if (allSeriesData && !forceReload) return allSeriesData;
  
  if (forceReload) {
    try {
      localStorage.removeItem('allSeriesData');
      localStorage.removeItem('allSeriesDataTime');
    } catch(e) {}
  }
  
  try {
    const cached = localStorage.getItem('allSeriesData');
    const cacheTime = localStorage.getItem('allSeriesDataTime');
    
    if (cached && cacheTime && !forceReload) {
      const age = Date.now() - parseInt(cacheTime);
      if (age < CONFIG.CACHE_TTL) {
        allSeriesData = JSON.parse(cached);
        console.log('✅ Загружено из кеша');
        return allSeriesData;
      }
    }
  } catch(e) {
    console.warn('Ошибка чтения кеша:', e);
  }
  
  console.log('⏳ Загрузка данных...');
  const data = await loadAllSeries();
  allSeriesData = data;
  
  try {
    localStorage.setItem('allSeriesData', JSON.stringify(data));
    localStorage.setItem('allSeriesDataTime', Date.now().toString());
    console.log('✅ Данные сохранены в кеш');
  } catch(e) {
    console.warn('Не удалось сохранить кеш:', e);
  }
  
  return data;
}

// ===== ФИЛЬТРЫ =====
function getFilterState() {
  const saved = localStorage.getItem('filterState');
  const defaultState = {
    catalog: { manufacturer: 'all', kind: 'all', sort: 'date-desc', search: '' },
    mycollection: { manufacturer: 'all', kind: 'all', search: '' },
    forsale: { manufacturer: 'all', kind: 'all', sort: 'date-desc', search: '', tab: 'figures' },
    wanted: { manufacturer: 'all', type: 'all', year: 'all', sort: 'date-desc', search: '' }
  };
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return { ...defaultState, ...parsed };
    } catch(e) {
      console.warn('Ошибка парсинга filterState:', e);
      return defaultState;
    }
  }
  return defaultState;
}

function saveFilterState(state) {
  try {
    localStorage.setItem('filterState', JSON.stringify(state));
  } catch(e) {
    console.warn('Не удалось сохранить состояние фильтров:', e);
  }
}

let filterState = getFilterState();

// ===== ЯЗЫК В URL =====
function updateUrlWithLang(lang) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    window.history.replaceState({}, '', url);
  } catch(e) {
    console.warn('Не удалось обновить URL:', e);
  }
}

function getLangFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get('lang');
  } catch(e) {
    return null;
  }
}

function initLangFromUrl() {
  const urlLang = getLangFromUrl();
  if (urlLang && (urlLang === 'ru' || urlLang === 'en')) {
    localStorage.setItem("lang", urlLang);
  }
}

// ===== ТЕМНАЯ ТЕМА =====
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  const themeBtn = document.querySelector('.theme-switch');
  if (themeBtn) {
    themeBtn.innerHTML = savedTheme === 'light' ? '🌙' : '☀️';
    themeBtn.onclick = () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
      themeBtn.innerHTML = newTheme === 'light' ? '🌙' : '☀️';
    };
  }
}

// ===== ЗАГРУЗКА ИЗОБРАЖЕНИЙ С ЗАЩИТОЙ =====
function loadImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        
        const timeout = setTimeout(() => {
            console.warn('⏱️ Таймаут загрузки:', src);
            resolve(createEmptyImage());
        }, 5000);
        
        img.onload = () => {
            clearTimeout(timeout);
            resolve(img);
        };
        
        img.onerror = () => {
            clearTimeout(timeout);
            console.warn('❌ Ошибка загрузки:', src);
            resolve(createEmptyImage());
        };
        
        img.src = src;
    });
}

// ===== ИЗВЛЕЧЕНИЕ ID ИЗ URL (ДЛЯ ВИДЕО) =====

function extractYouTubeId(url) {
  if (!url) return null;
const patterns = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  /^([a-zA-Z0-9_-]{11})$/
];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function extractVKId(url) {
  if (!url) return null;
  // https://vk.com/clip-230111118_456239019
  // https://vk.com/video-230111118_456239019
  // https://vk.com/video_ext.php?oid=-230111118&id=456239019
  const match1 = url.match(/vk\.(?:com|ru)\/(?:clip|video)(-?\d+)_(\d+)/);
  if (match1) {
    return { oid: match1[1], id: match1[2] };
  }
  const match2 = url.match(/[?&]oid=(-?\d+).*[?&]id=(\d+)/);
  if (match2) {
    return { oid: match2[1], id: match2[2] };
  }
  return null;
}

function extractTikTokId(url) {
  if (!url) return null;
  const match = url.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

// ===== СОЗДАНИЕ БЛОКА ВИДЕО =====

function createVideosBlock(videos, currentLang) {
  if (!videos) return '';

  const embeds = [];
  const links = [];

  // ===== YouTube — click-to-load =====
  if (videos.youtube && videos.youtube.length > 0) {
    videos.youtube.forEach(url => {
      const videoId = extractYouTubeId(url);
      if (videoId) {
        embeds.push(`
          <div class="video-embed video-lazy" data-provider="youtube" data-video-id="${videoId}">
            <img class="video-lazy-thumb" src="https://i.ytimg.com/vi/${videoId}/hqdefault.jpg" alt="YouTube video" loading="lazy" onerror="this.style.display='none'">
            <button type="button" class="video-lazy-play" aria-label="Play">▶</button>
            <div class="video-lazy-label">YouTube</div>
          </div>
        `);
      } else {
        links.push(`
          <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link youtube-link">
            <span class="video-link-icon">▶️</span>
            <span class="video-link-text">
              <span class="video-link-name">YouTube</span>
              <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
            </span>
          </a>
        `);
      }
    });
  }

  // ===== VK — click-to-load =====
  if (videos.vk && videos.vk.length > 0) {
    videos.vk.forEach(url => {
      const vkData = extractVKId(url);
      if (vkData) {
        embeds.push(`
          <div class="video-embed video-lazy video-lazy-vk" data-provider="vk" data-oid="${vkData.oid}" data-id="${vkData.id}">
            <div class="video-lazy-thumb video-lazy-thumb-vk">VK</div>
            <button type="button" class="video-lazy-play" aria-label="Play">▶</button>
            <div class="video-lazy-label">VK Видео</div>
          </div>
        `);
      } else {
        links.push(`
          <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link vk-link">
            <span class="video-link-icon">🔵</span>
            <span class="video-link-text">
              <span class="video-link-name">VK Видео</span>
              <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
            </span>
          </a>
        `);
      }
    });
  }

  // ===== TikTok =====
  if (videos.tiktok && videos.tiktok.length > 0) {
    videos.tiktok.forEach(url => {
      links.push(`
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link tiktok">
          <span class="video-link-icon">🎵</span>
          <span class="video-link-text">
            <span class="video-link-name">TikTok</span>
            <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
          </span>
        </a>
      `);
    });
  }

  // ===== Instagram =====
  if (videos.instagram && videos.instagram.length > 0) {
    videos.instagram.forEach(url => {
      links.push(`
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link instagram">
          <span class="video-link-icon">📸</span>
          <span class="video-link-text">
            <span class="video-link-name">Instagram</span>
            <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
          </span>
        </a>
      `);
    });
  }

  if (embeds.length === 0 && links.length === 0) return '';

  let html = `<div class="videos-section">
    <h2 data-i18n="videos">${currentLang === 'ru' ? 'Видео' : 'Videos'}</h2>`;

  if (embeds.length > 0) html += `<div class="videos-embeds">${embeds.join('')}</div>`;
  if (links.length > 0)  html += `<div class="videos-links">${links.join('')}</div>`;

  html += `</div>`;
  return html;
}

// ============================================================
// ОПЦИОНАЛЬНО: пауза видео при уходе с экрана
// ============================================================
// Если не нужно — закомментируйте этот блок.
(function() {
  if (!('IntersectionObserver' in window)) return;
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) return;
      const iframe = entry.target.querySelector('iframe');
      if (!iframe) return;
      const src = iframe.src || '';
      if (src.includes('youtube.com/embed')) {
        try {
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
            '*'
          );
        } catch (e) { /* игнор */ }
      }
    });
  }, { threshold: 0.3 });
  
  // Наблюдаем только те блоки, где есть iframe
  document.querySelectorAll('.video-embed, .video-card-player, .videos-section').forEach(el => {
    if (el.querySelector('iframe')) observer.observe(el);
  });
})();

// ===== QR-КОДЫ =====
function generateQRCode(figureId, seriesId, figureName, isSeries = false) {
  try {
    const currentLang = localStorage.getItem("lang") || "ru";

    const APP_SCHEME = 'kindercapsule://open';
    const WEB_BASE = 'https://manspo.github.io';
    
    let qrUrl;
    if (isSeries) {
      qrUrl = `${WEB_BASE}/series.html?id=${encodeURIComponent(seriesId)}`;
    } else {
      qrUrl = `${WEB_BASE}/series.html?id=${encodeURIComponent(seriesId)}#figure-${encodeURIComponent(figureId)}`;
    }

    const safeName = String(figureName || seriesId || "QR")
      .replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]/g, "_")
      .substring(0, 60);

    const modal = document.createElement("div");
    modal.className = "qr-modal";
    modal.innerHTML = `
      <div class="qr-modal-content">
        <button type="button" class="qr-modal-close">×</button>
        <h3 class="qr-title">${escapeHtml(isSeries ? (currentLang === 'ru' ? `Серия: ${figureName}` : `Series: ${figureName}`) : figureName)}</h3>
        <div class="qr-code-container"></div>
        <p class="qr-description">${currentLang === 'ru' ? 'QR-код' : 'QR code'}</p>
        <button type="button" class="qr-download-btn" id="qr-download-btn">💾 ${currentLang === 'ru' ? 'Сохранить' : 'Save'}</button>
      </div>
    `;
    document.body.appendChild(modal);

    const qrContainer = modal.querySelector(".qr-code-container");
    if (typeof QRCode === "undefined") {
      alert('Библиотека QR-кода не загружена');
      modal.remove();
      return;
    }

    new QRCode(qrContainer, {
      text: qrUrl,
      width: 240,
      height: 240,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H
    });

    modal.querySelector(".qr-modal-close").onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    const downloadBtn = document.getElementById("qr-download-btn");
    if (downloadBtn) {
      downloadBtn.onclick = async function() {
        try {
          const canvas = qrContainer.querySelector("canvas");
          if (!canvas) {
            alert('QR-код ещё не создан');
            return;
          }

          const dataUrl = canvas.toDataURL("image/png");
          const base64Data = dataUrl.split(',')[1];
          const fileName = `QR_${safeName}_${Date.now()}.png`;

          if (window.Capacitor && window.Capacitor.isNativePlatform()) {
            if (window.FileHelper) {
              try {
                const savedPath = await saveQRCodeNative(base64Data, fileName);
                if (savedPath) {
                  const msg = currentLang === 'ru'
                    ? `✅ QR-код сохранен в галерею!\n\n📁 Путь: ${savedPath}`
                    : `✅ QR code saved to gallery!\n\n📁 Path: ${savedPath}`;
                  alert(msg);
                  showSuccess('✅ QR-код сохранен в галерею');
                  modal.remove();
                  return;
                }
              } catch (nativeError) {
                console.warn('❌ Нативный метод не сработал:', nativeError);
              }
            }
            
            try {
              const Filesystem = window.Capacitor.Plugins.Filesystem;
              const Share = window.Capacitor.Plugins.Share;
              if (Filesystem) {
                const dirs = [
                  { dir: 3, name: 'Documents' },
                  { dir: 2, name: 'Cache' },
                  { dir: 1, name: 'Data' }
                ];
                for (const d of dirs) {
                  try {
                    const result = await Filesystem.writeFile({
                      path: fileName,
                      data: base64Data,
                      directory: d.dir,
                      recursive: true
                    });
                    alert(`✅ Сохранено в ${d.name}`);
                    if (Share) {
                      try {
                        await Share.share({
                          title: 'QR-код',
                          text: `QR-код для ${figureName}`,
                          url: result.uri,
                          dialogTitle: 'Открыть файл'
                        });
                      } catch (shareError) {}
                    }
                    showSuccess(`✅ QR-код сохранен в ${d.name}`);
                    modal.remove();
                    return;
                  } catch (dirError) {}
                }
              }
            } catch (fsError) {}
            throw new Error('Не удалось сохранить QR-код.');
          }
          
          const link = document.createElement("a");
          link.href = dataUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          setTimeout(() => document.body.removeChild(link), 100);
          showSuccess('✅ QR-код скачан');
          modal.remove();

        } catch (error) {
          alert(`❌ Ошибка: ${error.message}`);
        }
      };
    }
  } catch (error) {
    console.error('❌ Ошибка генерации QR:', error);
    alert('Не удалось создать QR-код');
  }
}

// ===== СОХРАНЕНИЕ ЧЕК-ЛИСТА ЧЕРЕЗ НАТИВНЫЙ МЕТОД =====
async function saveChecklistNative(base64Data, fileName) {
    return new Promise((resolve, reject) => {
        try {
            if (!window.FileHelper) {
                reject(new Error('FileHelper не найден.'));
                return;
            }
            
            window._checklistSaveCallback = function(result) {
                if (result && result !== 'null') {
                    resolve(result);
                } else {
                    reject(new Error('Не удалось сохранить чек-лист'));
                }
                window._checklistSaveCallback = null;
            };
            
            window.FileHelper.saveChecklist(base64Data, fileName);
            
            setTimeout(() => {
                if (window._checklistSaveCallback) {
                    window._checklistSaveCallback = null;
                    reject(new Error('Таймаут сохранения чек-листа'));
                }
            }, 15000);
            
        } catch (error) {
            reject(error);
        }
    });
}

window.saveChecklistNative = saveChecklistNative;

// ===== СОХРАНЕНИЕ QR ЧЕРЕЗ НАТИВНЫЙ МЕТОД =====
async function saveQRCodeNative(base64Data, fileName) {
    return new Promise((resolve, reject) => {
        try {
            if (!window.FileHelper) {
                reject(new Error('FileHelper не найден.'));
                return;
            }
            
            window._qrSaveCallback = function(result) {
                if (result && result !== 'null') {
                    resolve(result);
                } else {
                    reject(new Error('Не удалось сохранить файл'));
                }
            };
            
            window.FileHelper.saveQRCode(base64Data, fileName);
            
            setTimeout(() => {
                if (window._qrSaveCallback) {
                    window._qrSaveCallback = null;
                    reject(new Error('Таймаут сохранения'));
                }
            }, 10000);
            
        } catch (error) {
            reject(error);
        }
    });
}

// ===== ГАЛЕРЕЯ (ЛАЙТБОКС + НАЗВАНИЕ) =====
let lightboxImages = [];
let lightboxTitles = [];
let currentLightboxIndex = 0;
let currentZoom = 1;
let isPanning = false;
let startX = 0, startY = 0, translateX = 0, translateY = 0;

function updateLightboxArrows(idx) {
  const upBtn = document.getElementById('lightboxUpBtn');
  const downBtn = document.getElementById('lightboxDownBtn');
  if (!upBtn || !downBtn) return;

  // Проверяем, есть ли связка для текущего индекса
  const hasLink = window.seriesLinkedIndexes && window.seriesLinkedIndexes[idx] !== undefined;
  // Скрываем на мобильных (по желанию, можно убрать эту проверку)
  const isMobile = window.innerWidth <= 768;

  if (hasLink && !isMobile) {
    upBtn.style.display = 'flex';
    downBtn.style.display = 'flex';
  } else {
    upBtn.style.display = 'none';
    downBtn.style.display = 'none';
  }
}

window.openLightbox = function(index, images, titles) {
  try {
    lightboxImages = images || [];
    lightboxTitles = titles || [];
    currentLightboxIndex = typeof index === 'number' ? index : 0;
    const lightbox = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImg');

    resetZoom();
    document.body.style.overflow = 'hidden';

    if (lightbox && img && lightboxImages.length > 0) {
      const idx = Math.min(Math.max(currentLightboxIndex, 0), lightboxImages.length - 1);
      img.src = lightboxImages[idx];
	    img.style.transform = 'none'; // Принудительный сброс
        img.style.left = 'auto';
        img.style.margin = '0';

      updateLightboxTitle(idx);
      updateLightboxArrows(idx);
      lightbox.style.display = 'flex';
      
      // Принудительное центрирование после отображения
      setTimeout(() => {
        if (img) {
          img.style.transform = 'none';
          img.style.margin = 'auto';
        }
      }, 10);
      img.onload = function() { initZoomFeatures(); };
      if (img.complete) setTimeout(() => initZoomFeatures(), 50);
    }
  } catch(error) {
    console.error('Ошибка открытия лайтбокса:', error);
  }
};

function updateLightboxTitle(idx) {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;
  
  let titleEl = lightbox.querySelector('.lightbox-title');
  if (!titleEl) {
    titleEl = document.createElement('div');
    titleEl.className = 'lightbox-title';
    lightbox.appendChild(titleEl);
  }

  const data = lightboxTitles[idx] || {};
  // Если data - строка (для обратной совместимости), оборачиваем в объект
  const title = (typeof data === 'string') ? data : (data.title || '');
  const code = (typeof data === 'string') ? '' : (data.code || '');

  if (!title && !code) {
    titleEl.classList.add('hidden');
    titleEl.textContent = '';
  } else {
    titleEl.classList.remove('hidden');
    titleEl.innerHTML = `
      <div style="font-size: 16px; font-weight: 700;">${escapeHtml(title)}</div>
      ${code ? `<div style="font-size: 13px; color: #6b7280; font-weight: 400; margin-top: 4px;">${escapeHtml(code)}</div>` : ''}
    `;
  }
}
function resetZoom() {
  const img = document.getElementById('lightboxImg');
  if (!img) return;
  currentZoom = 1;
  translateX = 0; 
  translateY = 0;
  
  // Жестко сбрасываем стили
  img.style.transform = 'none'; 
  img.style.margin = 'auto';
  img.style.position = 'relative';
  img.style.left = 'auto';
  img.style.top = 'auto';
  
  img.classList.remove('zoomed');
  img.style.cursor = 'zoom-in';
  const titleEl = document.querySelector('#lightbox .lightbox-title');
  if (titleEl) titleEl.classList.remove('hidden');
}

function zoomIn() {
  const img = document.getElementById('lightboxImg');
  if (!img) return;
  if (currentZoom < CONFIG.MAX_ZOOM) {
    currentZoom = Math.min(CONFIG.MAX_ZOOM, currentZoom + CONFIG.ZOOM_STEP);
    img.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
    if (currentZoom > 1) {
      img.classList.add('zoomed');
      img.style.cursor = 'grab';
    }
    const titleEl = document.querySelector('#lightbox .lightbox-title');
    if (titleEl) titleEl.classList.add('hidden');
  }
}

function zoomOut() {
  const img = document.getElementById('lightboxImg');
  if (!img) return;
  if (currentZoom > 1) {
    currentZoom = Math.max(1, currentZoom - CONFIG.ZOOM_STEP);
    if (currentZoom <= 1) { translateX = 0; translateY = 0; }
    img.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
    if (currentZoom <= 1) {
      img.classList.remove('zoomed');
      img.style.cursor = 'zoom-in';
      const titleEl = document.querySelector('#lightbox .lightbox-title');
      if (titleEl) titleEl.classList.remove('hidden');
    }
  }
}

function initZoomFeatures() {
  const img = document.getElementById('lightboxImg');
  if (!img) return;

  if (img._touchStartHandler) img.removeEventListener('touchstart', img._touchStartHandler);
  if (img._touchMoveHandler) img.removeEventListener('touchmove', img._touchMoveHandler);
  if (img._touchEndHandler) img.removeEventListener('touchend', img._touchEndHandler);

  document.getElementById('zoomInBtn').onclick = (e) => { e.stopPropagation(); zoomIn(); };
  document.getElementById('zoomOutBtn').onclick = (e) => { e.stopPropagation(); zoomOut(); };
  document.getElementById('zoomResetBtn').onclick = (e) => { e.stopPropagation(); resetZoom(); };

  img.onclick = (e) => {
    e.stopPropagation();
    if (currentZoom > 1) resetZoom();
    else zoomIn();
  };

  img.onmousedown = (e) => {
    if (currentZoom <= 1) return;
    e.preventDefault();
    isPanning = true;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
    img.style.cursor = 'grabbing';
  };

  window.onmousemove = (e) => {
    if (!isPanning || currentZoom <= 1) return;
    e.preventDefault();
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    img.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
  };

  window.onmouseup = () => {
    if (isPanning) { isPanning = false; if (img) img.style.cursor = 'grab'; }
  };

  let touchStartDistance = 0, touchStartZoom = 1;
  let isTouching = false, isPanningTouch = false;
  let panStartX = 0, panStartY = 0;
  let swipeStartX = 0, swipeStartY = 0, swipeStartTime = 0, isSwiping = false;

  function handleTouchStart(e) {
    e.preventDefault();
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
    swipeStartTime = Date.now();
    isSwiping = true;
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchStartDistance = Math.hypot(dx, dy);
      touchStartZoom = currentZoom;
      isTouching = true;
      isSwiping = false;
    }
    if (currentZoom > 1 && e.touches.length === 1) {
      isPanningTouch = true;
      panStartX = e.touches[0].clientX - translateX;
      panStartY = e.touches[0].clientY - translateY;
      isSwiping = false;
    }
  }

  function handleTouchMove(e) {
    e.preventDefault();
    if (e.touches.length === 1 && isPanningTouch && currentZoom > 1) {
      translateX = e.touches[0].clientX - panStartX;
      translateY = e.touches[0].clientY - panStartY;
      img.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
      isSwiping = false;
    }
    if (e.touches.length === 2 && isTouching) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const distance = Math.hypot(dx, dy);
      let scale = touchStartZoom * (distance / touchStartDistance);
      scale = Math.min(CONFIG.MAX_ZOOM, Math.max(1, scale));
      if (scale !== currentZoom) {
        currentZoom = scale;
        img.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
        if (currentZoom > 1) {
          img.classList.add('zoomed');
          img.style.cursor = 'grab';
          const titleEl = document.querySelector('#lightbox .lightbox-title');
          if (titleEl) titleEl.classList.add('hidden');
        } else {
          img.classList.remove('zoomed');
          img.style.cursor = 'zoom-in';
          translateX = 0; translateY = 0;
          img.style.transform = 'scale(1) translate(0px, 0px)';
          const titleEl = document.querySelector('#lightbox .lightbox-title');
          if (titleEl) titleEl.classList.remove('hidden');
        }
      }
      isSwiping = false;
    }
  }

  function handleTouchEnd(e) {
    e.preventDefault();
    if (isSwiping && currentZoom <= 1) {
      const deltaX = e.changedTouches[0].clientX - swipeStartX;
      const deltaY = e.changedTouches[0].clientY - swipeStartY;
      const deltaTime = Date.now() - swipeStartTime;

      if (deltaTime < 300) {
        // 1. Горизонтальный свайп (листание)
        if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) {
          if (lightboxImages.length > 1) {
            if (deltaX > 0) prevLightboxImage();
            else nextLightboxImage();
          }
        } 
        // 2. Вертикальный свайп (связка фигурка-вкладыш)
        else if (Math.abs(deltaY) > 50 && Math.abs(deltaY) > Math.abs(deltaX)) {
          if (window.seriesLinkedIndexes && window.seriesLinkedIndexes[currentLightboxIndex] !== undefined) {
            openLightbox(window.seriesLinkedIndexes[currentLightboxIndex], lightboxImages, lightboxTitles);
          }
        }
      }
    }
    
    isPanningTouch = false;
    isTouching = false;
    isSwiping = false;
    if (currentZoom <= 1) { translateX = 0; translateY = 0; }
  }

  img._touchStartHandler = handleTouchStart;
  img._touchMoveHandler = handleTouchMove;
  img._touchEndHandler = handleTouchEnd;

  img.addEventListener('touchstart', handleTouchStart, { passive: false });
  img.addEventListener('touchmove', handleTouchMove, { passive: false });
  img.addEventListener('touchend', handleTouchEnd);
  img.addEventListener('touchcancel', handleTouchEnd);

  // ===== УПРАВЛЕНИЕ С КЛАВИАТУРЫ ДЛЯ ПК =====
  window.onkeydown = function(e) {
    const lightbox = document.getElementById('lightbox');
    // Работает только если лайтбокс открыт
    if (!lightbox || lightbox.style.display !== 'flex') return;

    if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      if (window.seriesLinkedIndexes && window.seriesLinkedIndexes[currentLightboxIndex] !== undefined) {
        openLightbox(window.seriesLinkedIndexes[currentLightboxIndex], lightboxImages, lightboxTitles);
      }
    } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      if (window.seriesLinkedIndexes && window.seriesLinkedIndexes[currentLightboxIndex] !== undefined) {
        openLightbox(window.seriesLinkedIndexes[currentLightboxIndex], lightboxImages, lightboxTitles);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevLightboxImage();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextLightboxImage();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    }
  };
  // ==========================================
}

window.closeLightbox = function() {
  document.getElementById('lightbox').style.display = 'none';
  document.body.style.overflow = '';
};

window.prevLightboxImage = function() {
  if (lightboxImages.length > 1) {
    currentLightboxIndex = (currentLightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
    const img = document.getElementById('lightboxImg');
    resetZoom();
    img.src = lightboxImages[currentLightboxIndex];
    updateLightboxTitle(currentLightboxIndex);
    updateLightboxArrows(currentLightboxIndex); 
    setTimeout(() => initZoomFeatures(), 100);
  }
};

window.nextLightboxImage = function() {
  if (lightboxImages.length > 1) {
    currentLightboxIndex = (currentLightboxIndex + 1) % lightboxImages.length;
    const img = document.getElementById('lightboxImg');
    resetZoom();
    img.src = lightboxImages[currentLightboxIndex];
    updateLightboxTitle(currentLightboxIndex);
    updateLightboxArrows(currentLightboxIndex); 
    setTimeout(() => initZoomFeatures(), 100);
  }
};

// ===== ПЕРЕВОДЫ =====
function applyTranslations() {
  const lang = localStorage.getItem("lang") || "ru";
  
  document.querySelectorAll('.flag').forEach(flag => {
    flag.classList.toggle('active', flag.dataset.lang === lang);
  });
  
  fetch(`lang/${lang}.json`)
    .then(r => r.json())
    .then(dict => {
      document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.dataset.i18n;
        if (dict[key]) {
          if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            el.placeholder = dict[key];
          } else {
            el.textContent = dict[key];
          }
        }
      });
      
      if (dict.title_home) document.title = dict.title_home;
      
      const sortSelect = document.getElementById('sortSelect');
      if (sortSelect) {
        Array.from(sortSelect.options).forEach(option => {
          const keyMap = {
  'date-desc': 'sort_date_desc',
  'date-asc': 'sort_date_asc',
  'name': 'sort_name_asc',
  'name-desc': 'sort_name_desc',
  'year': 'sort_year_asc',
  'year-desc': 'sort_year_desc'
};
          const key = keyMap[option.value];
          if (key && dict[key]) option.textContent = dict[key];
        });
      }
    })
    .catch(() => console.warn('Translation not available for:', lang));
}

function setLang(lang) {
  localStorage.setItem("lang", lang);
  updateUrlWithLang(lang);
  window.location.reload();
}

// ===== HOME PAGE =====
async function initHome() {
  showLoadingScreen();
  updateProgress(0, 'Начинаем загрузку...');
  
  try {
    if (filterState.catalog) {
      filterState.catalog.search = '';
      filterState.catalog.manufacturer = 'all';
      filterState.catalog.kind = 'all';
    }
    if (filterState.mycollection) {
      filterState.mycollection.search = '';
      filterState.mycollection.manufacturer = 'all';
      filterState.mycollection.kind = 'all';
    }
    if (filterState.forsale) {
      filterState.forsale.search = '';
      filterState.forsale.manufacturer = 'all';
      filterState.forsale.tab = 'figures';
    }
    if (filterState.wanted) {
      filterState.wanted.search = '';
      filterState.wanted.manufacturer = 'all';
      filterState.wanted.type = 'all';
      filterState.wanted.year = 'all';
    }
    if (filterState.videos) {
      filterState.videos.search = '';
    }
    saveFilterState(filterState);
    
    updateProgress(20, 'Загрузка списка серий...');
    
    const [data, manufacturers] = await Promise.all([
      loadData(),
      loadManufacturers()
    ]);
    
    updateProgress(50, 'Обработка данных...');
    window.manufacturers = manufacturers;
    const filteredData = data.filter(s => s.visible !== false);
    
    updateProgress(70, 'Обновление статистики...');
    await updateStats(filteredData);
    
    updateProgress(85, 'Загрузка последних серий...');
    loadLatestSeries(filteredData);
    
    updateProgress(95, 'Загрузка соцсетей...');
    const socialLinks = await loadSocialLinks();
    loadSocialGrid(socialLinks);
    applyTranslations();
    
    updateProgress(100, 'Готово!');
    setTimeout(showContent, 400);
    
  } catch(error) {
    console.error('Ошибка инициализации главной страницы:', error);
    const errorMsg = error.message === 'Превышено время ожидания' 
      ? 'Сервер не отвечает. Проверьте интернет.'
      : 'Не удалось загрузить данные. Проверьте соединение.';
    showErrorScreen(errorMsg);
    showError('Не удалось загрузить главную страницу');
  }
}

// ===== ЗАГРУЗКА СТАТИСТИКИ =====
async function loadStats() {
  try {
    const res = await fetch(`${BASE_URL}/data/stats.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки статистики:', error);
    return null;
  }
}

// ===== ОБНОВЛЕНИЕ СТАТИСТИКИ (НОВАЯ ВЕРСИЯ) =====
async function updateStats(data) {
  try {
    const totalSeriesSpan = document.getElementById('totalSeries');
    const totalFiguresSpan = document.getElementById('totalFigures');
    const totalInsertsSpan = document.getElementById('totalInserts');
    const totalForSaleSpan = document.getElementById('totalForSaleItems');
    const totalManufacturersSpan = document.getElementById('totalManufacturers');
    
    // Пробуем загрузить готовый stats.json
    const stats = await loadStats();
    
    if (stats) {
      // ✅ Мгновенно — используем готовые цифры
      if (totalSeriesSpan) totalSeriesSpan.textContent = stats.totalSeries;
      if (totalFiguresSpan) totalFiguresSpan.textContent = stats.totalFigures;
      if (totalInsertsSpan) totalInsertsSpan.textContent = stats.totalInserts;
      if (totalForSaleSpan) totalForSaleSpan.textContent = stats.totalForSale;
      if (totalManufacturersSpan) totalManufacturersSpan.textContent = stats.totalManufacturers;
      
      console.log('✅ Статистика загружена из stats.json');
      return;
    }
    
    // ⚠️ Фолбэк — если stats.json нет
    console.warn('⚠️ stats.json не найден, считаем вручную');
    
    if (totalSeriesSpan) totalSeriesSpan.textContent = data.length;
    
    if (totalManufacturersSpan) {
      try {
        const manufacturers = await loadManufacturers();
        totalManufacturersSpan.textContent = Object.keys(manufacturers).length;
      } catch {
        totalManufacturersSpan.textContent = '0';
      }
    }
    
    if (totalFiguresSpan || totalInsertsSpan || totalForSaleSpan) {
      const allSeries = await loadAllDataWithCache();
      let figuresCount = 0, insertsCount = 0, forSaleCount = 0;
      allSeries.forEach(series => {
        figuresCount += series.figures?.length || 0;
        insertsCount += series.inserts?.length || 0;
        forSaleCount += series.figures?.filter(f => f.forsale).length || 0;
        forSaleCount += series.extras?.filter(e => e.forsale).length || 0;
        forSaleCount += series.inserts?.filter(i => i.forsale).length || 0;
        forSaleCount += series.variants?.filter(v => v.forsale).length || 0;
      });
      if (totalFiguresSpan) totalFiguresSpan.textContent = figuresCount;
      if (totalInsertsSpan) totalInsertsSpan.textContent = insertsCount;
      if (totalForSaleSpan) totalForSaleSpan.textContent = forSaleCount;
    }
  } catch(error) {
    console.error('Ошибка обновления статистики:', error);
  }
}

async function initAbout() {
  try {
    await loadManufacturers();
    const data = await loadData();
    await updateStats(data);
    applyTranslations();
  } catch(error) {
    console.error('Ошибка инициализации about:', error);
    showError('Не удалось загрузить страницу "О нас"');
  }
}

function loadSocialGrid(socialLinks) {
  const grid = document.getElementById('socialGrid');
  if (!grid) return;
  
  if (!socialLinks || socialLinks.length === 0) {
    const currentLang = localStorage.getItem("lang") || "ru";
    grid.innerHTML = `<p style="text-align: center; color: #6b7280;">
      ${currentLang === 'ru' ? 'Социальные сети будут добавлены позже' : 'Social networks will be added later'}
    </p>`;
    return;
  }
  
  grid.innerHTML = socialLinks.map(social => `
    <a href="${escapeHtml(social.url)}" class="home-card social-card" target="_blank" rel="noopener noreferrer" style="border-top: 3px solid ${escapeHtml(social.color || '#4f46e5')};">
      <div class="social-icon-wrapper">
        <img src="${escapeHtml(social.icon)}" class="social-icon-img" alt="${escapeHtml(social.name)}" onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\'icon\' style=\'color: ${escapeHtml(social.color || '#4f46e5')}; font-size: 32px;\'>${escapeHtml(social.icon_emoji || '🔗')}</div>'">
      </div>
      <div class="home-title">${escapeHtml(social.name)}</div>
    </a>
  `).join('');
}

function loadLatestSeries(data) {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  
  const latest = data.slice(0, 3);
  const currentLang = localStorage.getItem("lang") || "ru";
  
  grid.innerHTML = latest.map(s => {
    const name = currentLang === 'en' && s.name_en ? s.name_en : s.name;
    const imageUrl = s.cover ? `${BASE_URL}/${s.cover}` : 'images/placeholder.svg';
    return `
      <a href="series.html?id=${escapeHtml(s.id)}" class="featured-card">
        <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
        <div class="featured-info">
          <h3>${escapeHtml(name)}</h3>
          <span class="featured-year">${escapeHtml(s.year)}</span>
        </div>
      </a>
    `;
  }).join('');
}

// ===== ЗАГРУЗКА ВИДЕО =====
async function loadVideos() {
  try {
    const res = await fetch(`${BASE_URL}/data/videos.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки видео:', error);
    return [];
  }
}

// ===== ЗАГРУЗКА ТОВАРОВ НА ПРОДАЖУ =====
async function loadForsale() {
  try {
    const res = await fetch(`${BASE_URL}/data/forsale.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки товаров:', error);
    return [];
  }
}

// ===== ЗАГРУЗКА СПИСКА ПОИСКА =====
async function loadWanted() {
  try {
    const res = await fetch(`${BASE_URL}/data/wanted.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки списка поиска:', error);
    return [];
  }
}

// ===== ЗАГРУЗКА КОЛЛЕКЦИИ =====
async function loadCollection() {
  try {
    const res = await fetch(`${BASE_URL}/data/collection.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки коллекции:', error);
    return [];
  }
}

// ===== ФИЛЬТРЫ ПО ТИПУ =====
function initKindFilters(containerId, currentKind, onKindChange) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const kinds = [
    { value: 'all', label_ru: 'Все', label_en: 'All' },
    { value: '', label_ru: 'Обычные', label_en: 'Regular' },
    { value: 'joy', label_ru: 'Джой', label_en: 'Joy' },
    { value: 'maxi', label_ru: 'Макси', label_en: 'Maxi' },
    { value: 'brioss', label_ru: 'Бриос', label_en: 'Brioss' }
  ];
  
  const currentLang = localStorage.getItem("lang") || "ru";
  
  container.innerHTML = kinds.map(kind => `
    <button class="kind-btn ${currentKind === kind.value ? 'active' : ''}" data-kind="${kind.value}">
      ${currentLang === 'ru' ? kind.label_ru : kind.label_en}
    </button>
  `).join('');
  
  container.querySelectorAll('.kind-btn').forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll('.kind-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onKindChange(btn.dataset.kind);
    };
  });
}

// ===== ЗАГРУЗКА ПОИСКОВОГО ИНДЕКСА =====
async function loadSearch() {
  try {
    const res = await fetch(`${BASE_URL}/data/search.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error('Ошибка загрузки поискового индекса:', error);
    return [];
  }
}

// ===== ПОИСК ПАРНОГО ВКЛАДЫША ДЛЯ ФИГУРКИ =====
// Ищем в searchIndex вкладыш в той же серии с тем же кодом
function findInsertForFigure(searchIndex, figure) {
  if (!searchIndex || !figure) return null;
  const code = (figure.code || '').trim().toUpperCase();
  if (!code) return null;
  const seriesId = figure.seriesId;
  if (!seriesId) return null;
  
  const match = searchIndex.find(item => 
    item.type === 'inserts' &&
    item.seriesId === seriesId &&
    (item.code || '').trim().toUpperCase() === code
  );
  return match || null;
}

// ===== CATALOG =====
async function initCatalog() {
  const grid = document.getElementById("catalogGrid");
  if (!grid) return;
  
  try {
    await loadManufacturers();
    let data = await loadData();
    data = data.filter(s => s.visible !== false);
    const manufacturers = await loadManufacturers();
    
    // ===== Карта кодов =====
    window.__codeCounts = {};
    try {
      const countsRes = await fetch(`${BASE_URL}/data/code-counts.json`);
      if (countsRes.ok) {
        window.__codeCounts = await countsRes.json();
      }
    } catch (e) {
      console.warn('Не удалось загрузить code-counts.json:', e);
    }
    
    // ===== Индекс одиночных фигурок =====
    window.__singlesIndex = {};
    try {
      const sRes = await fetch(`${BASE_URL}/data/singles/index.json`);
      if (sRes.ok) {
        window.__singlesIndex = await sRes.json();
      }
    } catch (e) {
      console.warn('Не удалось загрузить singles/index.json:', e);
    }
    
    const sort = document.getElementById("sortSelect");
    const searchInput = document.getElementById("searchInput");
    
    const urlParams = new URLSearchParams(window.location.search);
    const yearParam = urlParams.get('year');
    const manufacturerParam = urlParams.get('manufacturer');
    
    // ===== ПАГИНАЦИЯ =====
    const ITEMS_PER_PAGE = 24;
    let currentPage = parseInt(urlParams.get('page')) || 1;
    
    let currentFilter = filterState.catalog.manufacturer || 'all';
    let currentKindFilter = filterState.catalog.kind || 'all';
    let currentSort = filterState.catalog.sort || 'date-desc';
    let searchQuery = filterState.catalog.search || '';
    
    if (manufacturerParam && manufacturerParam !== 'all') {
      currentFilter = manufacturerParam;
      filterState.catalog.manufacturer = manufacturerParam;
      searchQuery = '';
      filterState.catalog.search = '';
    }
    if (yearParam) {
      searchQuery = yearParam;
      filterState.catalog.search = yearParam;
    }
    
    const filterGroup = document.querySelector('.filter-group');
    if (filterGroup) {
      const uniqueManufacturers = [...new Set(data.map(s => s.manufacturer))];
      const sortedManufacturers = manufacturerOrder.filter(m => uniqueManufacturers.includes(m));
      const currentLang = localStorage.getItem("lang") || "ru";
      
      filterGroup.innerHTML = '<button class="filter-btn" data-filter="all" data-i18n="all">Все</button>';
      sortedManufacturers.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        filterGroup.innerHTML += `<button class="filter-btn" data-filter="${m}">${displayName}</button>`;
      });
      
      const activeBtn = document.querySelector(`.filter-btn[data-filter="${currentFilter}"]`);
      if (activeBtn) activeBtn.classList.add('active');
      else document.querySelector('.filter-btn[data-filter="all"]')?.classList.add('active');
    }
    
    const kindFiltersWrapper = document.getElementById('kindFiltersWrapper');
    if (kindFiltersWrapper) {
      initKindFilters('kindFilters', currentKindFilter, (newKind) => {
        currentKindFilter = newKind;
        filterState.catalog.kind = currentKindFilter;
        saveFilterState(filterState);
        render();
      });
    }
    
    function updateKindFiltersVisibility() {
      if (kindFiltersWrapper) {
        if (currentFilter === 'kinder') {
          kindFiltersWrapper.style.display = 'block';
        } else {
          kindFiltersWrapper.style.display = 'none';
          if (currentKindFilter !== 'all') {
            currentKindFilter = 'all';
            filterState.catalog.kind = 'all';
            saveFilterState(filterState);
            render();
          }
        }
      }
    }
    
    if (sort) {
      sort.value = currentSort;
      sort.onchange = () => {
        currentSort = sort.value;
        filterState.catalog.sort = currentSort;
        saveFilterState(filterState);
        render();
      };
    }
    
    if (searchInput) {
      searchInput.value = searchQuery;
      searchInput.oninput = debounce((e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        filterState.catalog.search = searchQuery;
        saveFilterState(filterState);
        render();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    document.querySelectorAll("[data-filter]").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll("[data-filter]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        filterState.catalog.manufacturer = currentFilter;
        saveFilterState(filterState);
        updateKindFiltersVisibility();
        render();
      };
    });
    
    async function render() {
      let list = [...data];
      const currentLang = localStorage.getItem("lang") || "ru";
      
      if (currentFilter !== "all") {
        list = list.filter(s => s.manufacturer === currentFilter);
      }
      
      if (currentKindFilter !== "all" && currentFilter === 'kinder') {
        if (currentKindFilter === '') {
          list = list.filter(s => !s.kind || s.kind === '');
        } else {
          list = list.filter(s => s.kind === currentKindFilter);
        }
      }
      
      // ===== СБРОС ОДИНОЧНЫХ =====
      window.__matchedSingles = [];
      
      // ===== ПОИСК (С КОДАМИ И НАЗВАНИЯМИ) =====
      if (searchQuery) {
        const query = searchQuery.toLowerCase().trim();
        
        // Загружаем поисковый индекс (один раз)
        if (!window.searchIndex) {
          window.searchIndex = await loadSearch();
        }
        
        const matchedSeriesIds = new Set();
        
        // 1. Поиск по сериям
        list.forEach(s => {
          const nameRu = (s.name || '').toLowerCase();
          const nameEn = (s.name_en || s.name || '').toLowerCase();
          const yearStr = (s.year || '').toString();
          if (nameRu.includes(query) || nameEn.includes(query) || yearStr.includes(query)) {
            matchedSeriesIds.add(s.id);
          }
        });
        
        // 2. Поиск по фигуркам из серий
        window.searchIndex.forEach(item => {
          const code = (item.code || '').toLowerCase();
          const code2 = (item.code2 || '').toLowerCase();
          const nameRu = (item.name || '').toLowerCase();
          const nameEn = (item.name_en || '').toLowerCase();
          
          if (code.includes(query) || code2.includes(query) || nameRu.includes(query) || nameEn.includes(query)) {
            matchedSeriesIds.add(item.seriesId);
          }
        });
        
        // 2b. Поиск по одиночным фигуркам
        const singleKeys = Object.keys(window.__singlesIndex || {});
        for (const m of singleKeys) {
          try {
            const r = await fetch(`${BASE_URL}/data/singles/${m}.json`);
            if (!r.ok) continue;
            const arr = await r.json();
            if (!Array.isArray(arr)) continue;
            arr.forEach(item => {
              const code = (item.code || '').toLowerCase();
              const code2 = (item.code2 || '').toLowerCase();
              const nameRu = (item.name || '').toLowerCase();
              const nameEn = (item.name_en || '').toLowerCase();
              if (code.includes(query) || code2.includes(query) || nameRu.includes(query) || nameEn.includes(query)) {
                window.__matchedSingles.push({ ...item, manufacturer: m });
              }
            });
          } catch (e) {
            console.warn('Ошибка загрузки singles/', m, e);
          }
        }
        
        list = list.filter(s => matchedSeriesIds.has(s.id));
      }
      
      // ===== СОРТИРОВКА =====
      // Порядок в index.json = порядок добавления (первый = самый новый)
      const indexOrder = {};
      data.forEach((s, i) => { indexOrder[s.id] = i; });

      if (currentSort === "date-desc") {
        // Как в index.json — новые первыми
        list.sort((a, b) => (indexOrder[a.id] ?? 99999) - (indexOrder[b.id] ?? 99999));
      } else if (currentSort === "date-asc") {
        // Обратный порядок — старые первыми
        list.sort((a, b) => (indexOrder[b.id] ?? -1) - (indexOrder[a.id] ?? -1));
      } else if (currentSort === "year") {
        list.sort((a, b) => (a.year || 0) - (b.year || 0));
      } else if (currentSort === "year-desc") {
        list.sort((a, b) => (b.year || 0) - (a.year || 0));
      } else if (currentSort === "name") {
        list.sort((a, b) => {
          const nameA = (currentLang === 'en' && a.name_en ? a.name_en : a.name).toLowerCase();
          const nameB = (currentLang === 'en' && b.name_en ? b.name_en : b.name).toLowerCase();
          return nameA.localeCompare(nameB);
        });
      } else if (currentSort === "name-desc") {
        list.sort((a, b) => {
          const nameA = (currentLang === 'en' && a.name_en ? a.name_en : a.name).toLowerCase();
          const nameB = (currentLang === 'en' && b.name_en ? b.name_en : b.name).toLowerCase();
          return nameB.localeCompare(nameA);
        });
      }
      
      // ===== ПАГИНАЦИЯ =====
      const totalPages = Math.ceil(list.length / ITEMS_PER_PAGE);
      if (currentPage > totalPages) currentPage = totalPages || 1;
      const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
      const pageList = list.slice(startIdx, startIdx + ITEMS_PER_PAGE);

      // Счётчик найденных серий
      const catalogSubtitle = document.getElementById('catalogSubtitle');
      if (catalogSubtitle) {
        const totalCount = list.length;
        const pageInfo = totalPages > 1 ? ` · стр. ${currentPage}/${totalPages}` : '';
        catalogSubtitle.textContent = currentLang === 'ru'
          ? `Найдено серий: ${totalCount}${pageInfo}`
          : `Series found: ${totalCount}${pageInfo}`;
      }
	  
	  grid.innerHTML = '';
      
      if (list.length === 0 && (!window.__matchedSingles || window.__matchedSingles.length === 0)) {
        grid.innerHTML = '<p class="empty-message" data-i18n="nothing_found">Ничего не найдено</p>';
        applyTranslations();
        return;
      }
      
      // ===== КАРТОЧКИ СЕРИЙ =====
      for (const s of pageList) {
        const card = document.createElement('a');
        card.href = `series.html?id=${s.id}`;
        card.className = 'catalog-card';
        
        const name = currentLang === 'en' && s.name_en ? s.name_en : s.name;
        const manufacturerName = manufacturers[s.manufacturer]?.[currentLang] || s.manufacturer;
        
        const imageUrl = s.cover ? `${BASE_URL}/${s.cover}` : 'images/placeholder.svg';
        
        card.innerHTML = `
          <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
          <div class="card-body">
            <h3>${escapeHtml(name)}</h3>
            <div class="year">${escapeHtml(s.year)} · ${escapeHtml(manufacturerName)}</div>
          </div>
        `;
        
        grid.appendChild(card);
        
        // ===== БЕЙДЖИ СОВПАДЕНИЙ ПО ФИГУРКАМ =====
        if (searchQuery && window.searchIndex) {
          const query = searchQuery.toLowerCase().trim();
          const matchedFigures = window.searchIndex.filter(item => 
            item.seriesId === s.id && (
              (item.code || '').toLowerCase().includes(query) ||
              (item.name || '').toLowerCase().includes(query) ||
              (item.name_en || '').toLowerCase().includes(query)
            )
          );
          
          if (matchedFigures.length > 0) {
            const badgesHtml = matchedFigures.slice(0, 3).map(f => {
              const code = (f.code || '').trim();
              const count = code ? (window.__codeCounts[code.toLowerCase()] || 0) : 0;
              const isServiceType = f.type === 'inserts' || f.type === 'other';
              const isLink = code && count >= 2 && !isServiceType;
              
              if (isLink) {
                return `
                  <a href="same-figures.html?code=${encodeURIComponent(code)}" 
                     class="search-match-badge search-match-link"
                     title="${currentLang === 'ru' ? 'Найти все фигурки с этим кодом (' + count + ' шт.)' : 'Find all figures with this code (' + count + ' pcs)'}">
                    ${code ? `<b>${escapeHtml(code)}</b>` : ''}
                    ${escapeHtml(f.name || f.name_en || '')}
                    <span class="search-match-link-icon">🔗</span>
                  </a>
                `;
              }
              return `
                <span class="search-match-badge">
                  ${code ? `<b>${escapeHtml(code)}</b>` : ''}
                  ${escapeHtml(f.name || f.name_en || '')}
                </span>
              `;
            }).join('');
            
            const moreHtml = matchedFigures.length > 3 
              ? `<span class="search-match-more">+${matchedFigures.length - 3}</span>` 
              : '';
            
            card.querySelector('.card-body').insertAdjacentHTML('beforeend', `
              <div class="search-matches">${badgesHtml}${moreHtml}</div>
            `);
          }
        }
      }
      
      // ===== ОДИНОЧНЫЕ ФИГУРКИ В РЕЗУЛЬТАТАХ ПОИСКА =====
      if (searchQuery && window.__matchedSingles && window.__matchedSingles.length > 0) {
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.style.gridColumn = '1 / -1';
        divider.innerHTML = `🧩 ${currentLang === 'ru' ? 'Отдельные фигурки' : 'Single figures'} <span class="badge">${window.__matchedSingles.length}</span>`;
        grid.appendChild(divider);
        
        window.__matchedSingles.forEach(item => {
          const card = document.createElement('a');
          card.href = `single-figure.html?id=${encodeURIComponent(item.id)}&manufacturer=${encodeURIComponent(item.manufacturer)}`;
          card.className = 'catalog-card';
          
          const name = currentLang === 'en' && item.name_en ? item.name_en : item.name;
          const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
          const manufacturerName = manufacturers[item.manufacturer]?.[currentLang] || item.manufacturer;
          
          card.innerHTML = `
            <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
            <div class="card-body">
              <h3>${escapeHtml(name)}</h3>
              ${item.code ? `<div class="figure-catalog-code" style="margin:4px 0;">${escapeHtml(item.code)}</div>` : ''}
              <div class="year">${escapeHtml(item.year || '')} · ${escapeHtml(manufacturerName)} · ${currentLang === 'ru' ? 'Без серии' : 'No series'}</div>
            </div>
          `;
          
          grid.appendChild(card);
        });
      }
      
      // ===== ПАГИНАЦИЯ =====
      if (totalPages > 1) {
        const pag = document.createElement('div');
        pag.className = 'pagination';
        
        const mkPageBtn = (page, label, disabled, active) => {
          const btn = document.createElement('button');
          btn.className = 'page-btn' + (active ? ' active' : '');
          btn.textContent = label;
          btn.disabled = disabled;
          btn.type = 'button';
          btn.addEventListener('click', () => {
            if (disabled) return;
            currentPage = page;
            const url = new URL(window.location.href);
            url.searchParams.set('page', page);
            window.history.replaceState({}, '', url);
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
          return btn;
        };
        
        pag.appendChild(mkPageBtn(currentPage - 1, '‹', currentPage <= 1, false));
        
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);
        
        for (let i = startPage; i <= endPage; i++) {
          pag.appendChild(mkPageBtn(i, String(i), false, i === currentPage));
        }
        
        pag.appendChild(mkPageBtn(currentPage + 1, '›', currentPage >= totalPages, false));
        grid.appendChild(pag);
      }
      
      applyTranslations();
    }
    
    saveFilterState(filterState);
    updateKindFiltersVisibility();
    render();
  } catch(error) {
    console.error('Ошибка инициализации каталога:', error);
    showError('Не удалось загрузить каталог');
    grid.innerHTML = `<p class="error-message">❌ Ошибка загрузки каталога. Попробуйте обновить страницу.</p>`;
  }
}


// ===== MY COLLECTION (ОПТИМИЗИРОВАННАЯ ВЕРСИЯ) =====
async function initMyCollection() {
  const grid = document.getElementById("collectionGrid");
  if (!grid) return;
  
  try {
    await loadManufacturers();
    const manufacturers = await loadManufacturers();
    
    // ===== Карта кодов =====
    window.__codeCounts = {};
    try {
      const countsRes = await fetch(`${BASE_URL}/data/code-counts.json`);
      if (countsRes.ok) {
        window.__codeCounts = await countsRes.json();
      }
    } catch (e) {
      console.warn('Не удалось загрузить code-counts.json:', e);
    }
    
    // ===== ЗАГРУЗКА ЧЕРЕЗ COLLECTION.JSON =====
    const allSeries = await loadCollection();
    
    const searchInput = document.getElementById("searchInput");
    let searchQuery = filterState.mycollection.search || '';
    let currentFilter = filterState.mycollection.manufacturer || 'all';
    let currentKindFilter = filterState.mycollection.kind || 'all';
    
    const filterGroup = document.querySelector('.filter-group');
    if (filterGroup) {
      const uniqueManufacturers = [...new Set(allSeries.map(s => s.manufacturer))];
      const sortedManufacturers = manufacturerOrder.filter(m => uniqueManufacturers.includes(m));
      const currentLang = localStorage.getItem("lang") || "ru";
      
      filterGroup.innerHTML = '<button class="filter-btn" data-filter="all" data-i18n="all">Все</button>';
      sortedManufacturers.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        filterGroup.innerHTML += `<button class="filter-btn" data-filter="${m}">${displayName}</button>`;
      });
      
      const activeBtn = document.querySelector(`.filter-btn[data-filter="${currentFilter}"]`);
      if (activeBtn) activeBtn.classList.add('active');
      else document.querySelector('.filter-btn[data-filter="all"]')?.classList.add('active');
      
      document.querySelectorAll("[data-filter]").forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll("[data-filter]").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          currentFilter = btn.dataset.filter;
          filterState.mycollection.manufacturer = currentFilter;
          saveFilterState(filterState);
          render();
        };
      });
    }
    
    const kindFiltersWrapper = document.getElementById('kindFiltersWrapper');
    if (kindFiltersWrapper) {
      initKindFilters('kindFilters', currentKindFilter, (newKind) => {
        currentKindFilter = newKind;
        filterState.mycollection.kind = currentKindFilter;
        saveFilterState(filterState);
        render();
      });
    }
    
    function updateKindFiltersVisibility() {
      if (kindFiltersWrapper) {
        if (currentFilter === 'kinder') {
          kindFiltersWrapper.style.display = 'block';
        } else {
          kindFiltersWrapper.style.display = 'none';
          if (currentKindFilter !== 'all') {
            currentKindFilter = 'all';
            filterState.mycollection.kind = 'all';
            saveFilterState(filterState);
            render();
          }
        }
      }
    }
    
    if (searchInput) {
      searchInput.value = searchQuery;
      searchInput.oninput = debounce((e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        filterState.mycollection.search = searchQuery;
        saveFilterState(filterState);
        render();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    async function render() {
      let list = [...allSeries];
      const currentLang = localStorage.getItem("lang") || "ru";
      
      if (currentFilter !== "all") {
        list = list.filter(s => s.manufacturer === currentFilter);
      }
      if (currentKindFilter !== "all" && currentFilter === 'kinder') {
        if (currentKindFilter === '') {
          list = list.filter(s => !s.kind || s.kind === '');
        } else {
          list = list.filter(s => s.kind === currentKindFilter);
        }
      }
      if (searchQuery) {
        const query = searchQuery.toLowerCase().trim();
        
        // Загружаем search.json (один раз)
        if (!window.searchIndex) {
          window.searchIndex = await loadSearch();
        }
        
        // Пробуем найти совпадения в коллекции через searchIndex
        const matchedSeriesIds = new Set();
        
        // 1. Поиск по сериям
        list.forEach(s => {
          const nameRu = (s.name || '').toLowerCase();
          const nameEn = (s.name_en || s.name || '').toLowerCase();
          const yearStr = (s.year || '').toString();
          if (nameRu.includes(query) || nameEn.includes(query) || yearStr.includes(query)) {
            matchedSeriesIds.add(s.id);
          }
        });
        
        // 2. Поиск по фигуркам (только owned)
        window.searchIndex.forEach(item => {
          if (!item.owned && !item.owned2) return; // Если есть в коллекции хотя бы один код
          const code = (item.code || '').toLowerCase();
          const code2 = (item.code2 || '').toLowerCase();
          const nameRu = (item.name || '').toLowerCase();
          const nameEn = (item.name_en || '').toLowerCase();
          
          if (code.includes(query) || code2.includes(query) || nameRu.includes(query) || nameEn.includes(query)) {
            matchedSeriesIds.add(item.seriesId);
          }
        });
		
		        // 2b. Поиск по одиночным фигуркам
        if (!window.singlesIndex) {
          try {
            const sRes = await fetch(`${BASE_URL}/data/singles/index.json`);
            window.singlesIndex = sRes.ok ? await sRes.json() : {};
          } catch (e) {
            window.singlesIndex = {};
          }
        }
        
        // Собираем совпадения среди одиночных фигурок
        window.__matchedSingles = window.__matchedSingles || [];
        const singleKeys = Object.keys(window.singlesIndex || {});
        const singleMatches = [];
        
        for (const m of singleKeys) {
          try {
            const r = await fetch(`${BASE_URL}/data/singles/${m}.json`);
            if (!r.ok) continue;
            const arr = await r.json();
            if (!Array.isArray(arr)) continue;
            arr.forEach(item => {
              const code = (item.code || '').toLowerCase();
              const nameRu = (item.name || '').toLowerCase();
              const nameEn = (item.name_en || '').toLowerCase();
              if (code.includes(query) || nameRu.includes(query) || nameEn.includes(query)) {
                singleMatches.push({ ...item, manufacturer: m });
              }
            });
          } catch (e) {}
        }
        window.__matchedSingles = singleMatches;
        
        list = list.filter(s => matchedSeriesIds.has(s.id));
      }
      
      // ===== ОБНОВЛЕНИЕ ПРОГРЕССА С УЧЕТОМ ФИЛЬТРОВ =====
      let allOwned = 0, allTotal = 0;
      let sumOwnedFigs = 0, sumTotalFigs = 0;
      let sumOwnedExtras = 0, sumTotalExtras = 0;
      let sumOwnedVariants = 0, sumTotalVariants = 0;

      list.forEach(s => {
        const fOwned = s.ownedFigures || 0;
        const fTotal = s.totalFigures || 0;
        const eOwned = s.ownedExtras || 0;
        const eTotal = s.totalExtras || 0;
        const vOwned = s.ownedVariants || 0;
        const vTotal = s.totalVariants || 0;

        sumOwnedFigs += fOwned;       sumTotalFigs += fTotal;
        sumOwnedExtras += eOwned;     sumTotalExtras += eTotal;
        sumOwnedVariants += vOwned;   sumTotalVariants += vTotal;

        const currentOwned = fOwned + eOwned + vOwned;
        const currentTotal = fTotal + eTotal + vTotal;

        s.calculatedOwned = currentOwned;
        s.calculatedTotal = currentTotal;

        allOwned += currentOwned;
        allTotal += currentTotal;
      });

      const totalOwnedFiguresSpan = document.getElementById('totalOwnedFigures');
      const totalOwnedSeriesSpan = document.getElementById('totalOwnedSeries');
      
      if (totalOwnedFiguresSpan) totalOwnedFiguresSpan.textContent = allOwned;
      if (totalOwnedSeriesSpan) totalOwnedSeriesSpan.textContent = list.length;

      const progressFill = document.getElementById('progressFill');
      const progressPercent = document.getElementById('progressPercent');
      const progressOwned = document.getElementById('progressOwned');
      const progressMissing = document.getElementById('progressMissing');

      if (progressFill) {
        const missing = Math.max(0, allTotal - allOwned);
        const percent = allTotal > 0 ? Math.round((allOwned / allTotal) * 100) : 0;

        progressFill.style.width = percent + '%';
        if (progressPercent) progressPercent.textContent = allTotal > 0 ? percent + '%' : '—';
        if (progressOwned) progressOwned.textContent = allOwned;
        if (progressMissing) progressMissing.textContent = missing;
      }

      const setTypeProgress = (type, owned, total) => {
        const row = document.querySelector(`.type-progress-row[data-type="${type}"]`);
        if (!row) return;
        if (!total) { row.style.display = 'none'; return; }
        row.style.display = '';
        const pct = Math.round((owned / total) * 100);
        const fill = document.getElementById(`${type}ProgressFill`);
        const count = document.getElementById(`${type}ProgressCount`);
        const percentEl = document.getElementById(`${type}ProgressPercent`);
        if (fill) fill.style.width = pct + '%';
        if (count) count.textContent = `${owned} / ${total}`;
        if (percentEl) percentEl.textContent = pct + '%';
      };
      
      setTypeProgress('figures', sumOwnedFigs, sumTotalFigs);
      setTypeProgress('extras', sumOwnedExtras, sumTotalExtras);
      setTypeProgress('variants', sumOwnedVariants, sumTotalVariants);

      
      grid.innerHTML = "";
      if (list.length === 0) {
        grid.innerHTML = '<p class="empty-message" data-i18n="empty_collection">В коллекции пока нет серий</p>';
        applyTranslations();
        return;
      }
      
      list.forEach(s => {
        const a = document.createElement("a");
        a.href = `collection-series.html?id=${s.id}`;
        a.className = "catalog-card collection-card";
        const name = currentLang === 'en' && s.name_en ? s.name_en : s.name;
        const manufacturerName = manufacturers[s.manufacturer]?.[currentLang] || s.manufacturer;
        
        const collectionText = currentLang === 'ru' 
          ? `В коллекции: ${s.calculatedOwned} шт. из ${s.calculatedTotal}` 
          : `In collection: ${s.calculatedOwned} pcs of ${s.calculatedTotal}`;
        
        // Проверка на полный сбор (100%)
        const isComplete = s.calculatedTotal > 0 && s.calculatedOwned === s.calculatedTotal;
        
        // ДОБАВЛЯЕМ КЛАСС is-complete ДЛЯ ЗОЛОТОЙ ОБВОДКИ
        if (isComplete) {
          a.classList.add('is-complete');
        }

        const imageUrl = s.cover ? `${BASE_URL}/${s.cover}` : 'images/placeholder.svg';
        
        a.innerHTML = `
          <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
          <div class="card-body">
            <h3>${escapeHtml(name)}</h3>
            <div class="year">${escapeHtml(s.year)} · ${escapeHtml(manufacturerName)}</div>
            <div class="collection-stats">${escapeHtml(collectionText)}</div>
            
            <div class="forsale-wrapper">
              ${s.forSaleCount > 0 ? `<div class="forsale-count">💰 ${currentLang === 'ru' ? 'Есть в продаже' : 'For sale'}</div>` : `<div class="forsale-count forsale-placeholder">&nbsp;</div>`}
            </div>
          </div>
        `;
        grid.appendChild(a);
        
        // ===== БЕЙДЖИ СОВПАДЕНИЙ ПО ФИГУРКАМ =====
        if (searchQuery && window.searchIndex) {
          const query = searchQuery.toLowerCase().trim();
          const matchedFigures = window.searchIndex.filter(item => 
            item.seriesId === s.id && item.owned &&
            (
              (item.code || '').toLowerCase().includes(query) ||
              (item.name || '').toLowerCase().includes(query) ||
              (item.name_en || '').toLowerCase().includes(query)
            )
          );
          
          if (matchedFigures.length > 0) {
            const badgesHtml = matchedFigures.slice(0, 3).map(f => {
              const code = (f.code || '').trim();
              const count = code ? (window.__codeCounts[code.toLowerCase()] || 0) : 0;
              const isServiceType = f.type === 'inserts' || f.type === 'other';
              const isLink = code && count >= 2 && !isServiceType;
              
              if (isLink) {
                return `
                  <a href="same-figures.html?code=${encodeURIComponent(code)}" 
                     class="search-match-badge search-match-link"
                     title="${currentLang === 'ru' ? 'Найти все фигурки с этим кодом (' + count + ' шт.)' : 'Find all figures with this code (' + count + ' pcs)'}">
                    ${code ? `<b>${escapeHtml(code)}</b>` : ''}
                    ${escapeHtml(f.name || f.name_en || '')}
                    <span class="search-match-link-icon">🔗</span>
                  </a>
                `;
              }
              return `
                <span class="search-match-badge">
                  ${code ? `<b>${escapeHtml(code)}</b>` : ''}
                  ${escapeHtml(f.name || f.name_en || '')}
                </span>
              `;
            }).join('');
            
            const moreHtml = matchedFigures.length > 3 
              ? `<span class="search-match-more">+${matchedFigures.length - 3}</span>` 
              : '';
            
            a.querySelector('.card-body').insertAdjacentHTML('beforeend', `
              <div class="search-matches">${badgesHtml}${moreHtml}</div>
            `);
          }
        }
      });
      applyTranslations();
    }
    
    updateKindFiltersVisibility();
    render();
  } catch(error) {
    console.error('Ошибка инициализации коллекции:', error);
    showError('Не удалось загрузить коллекцию');
    grid.innerHTML = `<p class="error-message">❌ Ошибка загрузки коллекции. Попробуйте обновить страницу.</p>`;
  }
}

// ===== VIDEOS PAGE (ВИДЕОАРХИВ) =====
async function initVideos() {
  const grid = document.getElementById("videosGrid");
  if (!grid) return;
  
  try {
    await loadManufacturers();
    const manufacturers = await loadManufacturers();
    const currentLang = localStorage.getItem("lang") || "ru";
    
    // ===== ЗАГРУЗКА ЧЕРЕЗ VIDEOS.JSON =====
    const allVideos = await loadVideos();
    
    // ===== СОСТОЯНИЕ =====
    let currentHost = localStorage.getItem('videosHost') || 'youtube';
    let currentSearch = filterState.videos?.search || '';
    let currentPage = 1;
    const ITEMS_PER_PAGE = 12;
    
    // ===== ФИЛЬТРЫ ХОСТИНГОВ =====
    const hosts = [
      { value: 'youtube', label: 'YouTube', icon: '▶️' },
      { value: 'vk', label: 'VK', icon: '🔵' },
      { value: 'tiktok', label: 'TikTok', icon: '🎵' },
      { value: 'instagram', label: 'Instagram', icon: '📸' }
    ];
    
    const filterGroup = document.getElementById('videosFilterGroup');
    if (filterGroup) {
      filterGroup.innerHTML = hosts.map(h => `
        <button class="filter-btn ${currentHost === h.value ? 'active' : ''}" data-host="${h.value}">
          ${h.icon} ${h.label}
        </button>
      `).join('');
      
      filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
          filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentHost = btn.dataset.host;
          localStorage.setItem('videosHost', currentHost);
          currentPage = 1;
          render();
        };
      });
    }
    
    // ===== ПОИСК =====
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.value = currentSearch;
      searchInput.oninput = debounce((e) => {
        currentSearch = e.target.value.toLowerCase().trim();
        if (!filterState.videos) filterState.videos = {};
        filterState.videos.search = currentSearch;
        saveFilterState(filterState);
        currentPage = 1;
        render();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    // ===== ИЗВЛЕЧЕНИЕ ID ИЗ URL =====
    function extractYouTubeId(url) {
      if (!url) return null;
const patterns = [
  /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  /^([a-zA-Z0-9_-]{11})$/
];
      for (const p of patterns) {
        const m = url.match(p);
        if (m) return m[1];
      }
      return null;
    }
    
    function extractVKId(url) {
      if (!url) return null;
      const match1 = url.match(/vk\.(?:com|ru)\/(?:clip|video)(-?\d+)_(\d+)/);
      if (match1) return { oid: match1[1], id: match1[2] };
      const match2 = url.match(/[?&]oid=(-?\d+).*[?&]id=(\d+)/);
      if (match2) return { oid: match2[1], id: match2[2] };
      return null;
    }
    
    function extractTikTokId(url) {
      if (!url) return null;
      const match = url.match(/\/video\/(\d+)/);
      return match ? match[1] : null;
    }
    
    // ===== СОЗДАНИЕ ПЛЕЕРА =====
    function createPlayer(video) {
      const host = video.host;
      const url = video.url;
      
if (host === 'youtube') {
  const videoId = extractYouTubeId(url);
  if (videoId) {
    return `
      <div class="video-embed video-lazy" data-provider="youtube" data-video-id="${videoId}">
        <img class="video-lazy-thumb" src="https://i.ytimg.com/vi/${videoId}/hqdefault.jpg" alt="YouTube video" loading="lazy" onerror="this.style.display='none'">
        <button type="button" class="video-lazy-play" aria-label="Play">▶</button>
        <div class="video-lazy-label">YouTube</div>
      </div>
    `;
  }
}
      
if (host === 'vk') {
  const vkData = extractVKId(url);
  if (vkData) {
    return `
      <div class="video-embed video-lazy video-lazy-vk" data-provider="vk" data-oid="${vkData.oid}" data-id="${vkData.id}">
        <div class="video-lazy-thumb video-lazy-thumb-vk">VK</div>
        <button type="button" class="video-lazy-play" aria-label="Play">▶</button>
        <div class="video-lazy-label">VK Видео</div>
      </div>
    `;
  }
}
      
      if (host === 'tiktok') {
        const videoId = extractTikTokId(url);
        if (videoId) {
          return `
            <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link tiktok">
              <span class="video-link-icon">🎵</span>
              <span class="video-link-text">
                <span class="video-link-name">TikTok</span>
                <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
              </span>
            </a>
          `;
        }
      }
      
      if (host === 'instagram') {
        return `
          <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link instagram">
            <span class="video-link-icon">📸</span>
            <span class="video-link-text">
              <span class="video-link-name">Instagram</span>
              <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть видео' : 'Open video'}</span>
            </span>
          </a>
        `;
      }
      
      // Фолбэк — ссылка
      return `
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="video-link">
          <span class="video-link-icon">🔗</span>
          <span class="video-link-text">
            <span class="video-link-name">${escapeHtml(host)}</span>
            <span class="video-link-hint">${currentLang === 'ru' ? 'Открыть' : 'Open'}</span>
          </span>
        </a>
      `;
    }
    
    // ===== ПАГИНАЦИЯ =====
    // currentPage — НЕ параметр, а внешняя переменная initVideos.
    function renderPagination(totalItems, itemsPerPage) {
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      if (totalPages <= 1) return null;
      
      const container = document.createElement('div');
      container.className = 'pagination';
      
      const prevBtn = document.createElement('button');
      prevBtn.className = 'page-btn';
      prevBtn.textContent = '‹';
      prevBtn.type = 'button';
      prevBtn.disabled = currentPage <= 1;
      prevBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (currentPage > 1) {
          currentPage = currentPage - 1;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      container.appendChild(prevBtn);
      
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + 4);
      if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
      }
      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.dataset.page = i;
        btn.type = 'button';
        
        (function(pageNum) {
          btn.addEventListener('click', function(e) {
            e.preventDefault();
            currentPage = pageNum;
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        })(i);
        
        container.appendChild(btn);
      }
      
      const nextBtn = document.createElement('button');
      nextBtn.className = 'page-btn';
      nextBtn.textContent = '›';
      nextBtn.type = 'button';
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (currentPage < totalPages) {
          currentPage = currentPage + 1;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      container.appendChild(nextBtn);
      
      return container;
    }
    
    // ===== СОЗДАНИЕ КАРТОЧКИ ВИДЕО =====
    function createVideoCard(video) {
      const card = document.createElement('div');
      card.className = 'video-card';
      
      const seriesName = currentLang === 'en' && video.seriesName_en 
        ? video.seriesName_en 
        : video.seriesName;
      
      const manufacturerName = manufacturers[video.manufacturer]?.[currentLang] || video.manufacturer;
      
      card.innerHTML = `
        <div class="video-card-player">
          ${createPlayer(video)}
        </div>
        <a href="series.html?id=${escapeHtml(video.seriesId)}" class="video-card-series">
          <div class="video-card-series-icon">📚</div>
          <div class="video-card-series-info">
            <div class="video-card-series-name">${escapeHtml(seriesName)}</div>
            <div class="video-card-series-meta">${escapeHtml(video.year)} · ${escapeHtml(manufacturerName)}</div>
          </div>
        </a>
      `;
      
      return card;
    }
    
    // ===== РЕНДЕР =====
    function render() {
      // Фильтрация
      let filtered = allVideos.filter(v => v.host === currentHost);
      
      if (currentSearch) {
        const query = currentSearch.toLowerCase();
        filtered = filtered.filter(v => 
          (v.seriesName || '').toLowerCase().includes(query) ||
          (v.seriesName_en || '').toLowerCase().includes(query)
        );
      }
      
      // Счётчик
      const counter = document.getElementById('videosCounter');
      if (counter) {
        const label = currentLang === 'ru' ? 'Найдено видео' : 'Videos found';
        counter.textContent = `${label}: ${filtered.length}`;
      }
      
      // Пустой результат
      grid.innerHTML = '';
      if (filtered.length === 0) {
        const emptyMsg = currentLang === 'ru' 
          ? 'Видео не найдены' 
          : 'No videos found';
        grid.innerHTML = `<p class="empty-message">${emptyMsg}</p>`;
        return;
      }
      
      // Пагинация
      const start = (currentPage - 1) * ITEMS_PER_PAGE;
      const end = start + ITEMS_PER_PAGE;
      const paginated = filtered.slice(start, end);
      
      paginated.forEach(video => grid.appendChild(createVideoCard(video)));
      
      // Пагинация
      const pag = renderPagination(filtered.length, ITEMS_PER_PAGE);
      if (pag) grid.appendChild(pag);
    }
    
    render();
  } catch(error) {
    console.error('Ошибка инициализации видеоархива:', error);
    showError('Не удалось загрузить видеоархив');
    grid.innerHTML = `<p class="error-message">❌ Ошибка загрузки. Попробуйте обновить страницу.</p>`;
  }
}

// ===== FOR SALE (ПОЛНАЯ ВЕРСИЯ С ПОДДЕРЖКОЙ SINGLE) =====
async function initForSale() {
  const grid = document.getElementById("forsaleGrid");
  if (!grid) return;
  
  try {
    await loadManufacturers();
    const manufacturers = await loadManufacturers();
    let currentLang = localStorage.getItem("lang") || "ru";
    
    // ===== ЗАГРУЗКА ЧЕРЕЗ FORSALE.JSON =====
    const allItems = await loadForsale();
    
    // Порядок в forsale.json (для сортировки «как в файле»)
    const forsaleIndexOrder = {};
    allItems.forEach((item, i) => { forsaleIndexOrder[item.id] = i; });
    
    // Разбиваем по типам
    let figureItems = [];       // figure + single
    let extraItems = [];
    let insertItems = [];
    let variantItems = [];
    let fullSeriesItems = [];
    
    allItems.forEach(item => {
      // ===== ПОЛНЫЕ СЕРИИ =====
      if (item.type === 'full') {
        const mappedFull = {
          id: item.id,
          seriesId: item.seriesId,
          name: (currentLang === 'en' && item.name_en) ? item.name_en : item.name,
          name_en: item.name_en || '',
          image: item.image,
          avito: item.avito,
          seriesName: (currentLang === 'en' && item.seriesName_en) ? item.seriesName_en : item.seriesName,
          seriesName_en: item.seriesName_en || '',
          seriesYear: item.seriesYear,
          manufacturer: item.manufacturer,
          price: (currentLang === 'en' && item.price_en) ? item.price_en : (item.price || ''),
          condition: (currentLang === 'en' ? item.condition_en : item.condition) || '',
          type: 'full',
          code: '',
          code2: '',
          date_added: item.date_added || '',
          forsale_date: item.forsale_date || ''
        };
        fullSeriesItems.push(mappedFull);
        return;
      }

      // ===== ФИГУРКИ, ВАРИАНТЫ, ДОПЫ, ВКЛАДЫШИ =====
      // Добавляем одну карточку, если в продаже хотя бы один код
      if (item.forsale === true || item.forsale2 === true) {
        const mapped = {
          id: item.id,
          seriesId: item.seriesId,
          name: (currentLang === 'en' && item.name_en) ? item.name_en : item.name,
          name_en: item.name_en || '',
          image: item.image,
          avito: item.avito,
          seriesName: (currentLang === 'en' && item.seriesName_en) ? item.seriesName_en : item.seriesName,
          seriesName_en: item.seriesName_en || '',
          seriesYear: item.seriesYear,
          manufacturer: item.manufacturer,
          // Если продан код 1, берем цену 1, иначе цену 2
          price: item.forsale ? ((currentLang === 'en' && item.price_en) ? item.price_en : (item.price || '')) : ((currentLang === 'en' && item.price2_en) ? item.price2_en : (item.price2 || '')),
          condition: item.forsale ? ((currentLang === 'en' ? item.condition_en : item.condition) || '') : ((currentLang === 'en' ? item.condition2_en : item.condition2) || ''),
          type: item.type,
          code: item.code || '',
          code2: item.code2 || '', // Сохраняем второй код
          forsale: item.forsale === true,
          forsale2: item.forsale2 === true,
          date_added: item.date_added || '',
          forsale_date: item.forsale_date || item.forsale_date2 || ''
        };
        
        if (item.type === 'figure' || item.type === 'single') figureItems.push(mapped);
        else if (item.type === 'variant') variantItems.push(mapped);
        else if (item.type === 'extra') extraItems.push(mapped);
        else if (item.type === 'insert') insertItems.push(mapped);
      }
    });
    
    let currentManufacturer = filterState.forsale.manufacturer || 'all';
    let currentSearch = filterState.forsale.search || '';
    let currentSort = filterState.forsale.sort || 'date-desc';
    
    let figuresPage = 1, insertsPage = 1, seriesPage = 1;
    
    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");
    
    if (searchInput) {
      searchInput.value = currentSearch;
      searchInput.oninput = debounce((e) => {
        currentSearch = e.target.value.toLowerCase();
        filterState.forsale.search = currentSearch;
        saveFilterState(filterState);
        figuresPage = 1; insertsPage = 1; seriesPage = 1;
        renderItems();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    if (sortSelect) {
      sortSelect.value = currentSort;
      sortSelect.onchange = () => {
        currentSort = sortSelect.value;
        filterState.forsale.sort = currentSort;
        saveFilterState(filterState);
        figuresPage = 1; insertsPage = 1; seriesPage = 1;
        renderItems();
      };
    }
    
    // ===== ФИЛЬТР + СОРТИРОВКА =====
    function applyFiltersAndSort(items) {
      let filtered = [...items];
      
      if (currentManufacturer !== 'all') {
        filtered = filtered.filter(i => i.manufacturer === currentManufacturer);
      }
      
      if (currentSearch) {
        const query = currentSearch.toLowerCase();
        filtered = filtered.filter(i => {
          const textToSearch = [
            i.name || '',
            i.name_en || '',
            i.seriesName || '',
            i.seriesName_en || '',
            i.code || '',
            i.code2 || '',
            i.seriesYear ? String(i.seriesYear) : ''
          ].join(' ').toLowerCase();
          
          return textToSearch.includes(query);
        });
      }
      
      if (currentSort === 'date-desc') {
        filtered.sort((a, b) => {
          const da = a.forsale_date || a.date_added || '';
          const db = b.forsale_date || b.date_added || '';
          if (db !== da) return db.localeCompare(da);
          return (forsaleIndexOrder[a.id] ?? 99999) - (forsaleIndexOrder[b.id] ?? 99999);
        });
      } else if (currentSort === 'date-asc') {
        filtered.sort((a, b) => {
          const da = a.forsale_date || a.date_added || '';
          const db = b.forsale_date || b.date_added || '';
          if (da !== db) return da.localeCompare(db);
          return (forsaleIndexOrder[a.id] ?? 99999) - (forsaleIndexOrder[b.id] ?? 99999);
        });
      } else if (currentSort === 'year') {
        filtered.sort((a, b) => (a.seriesYear || 0) - (b.seriesYear || 0));
      } else if (currentSort === 'year-desc') {
        filtered.sort((a, b) => (b.seriesYear || 0) - (a.seriesYear || 0));
      } else if (currentSort === 'name') {
        filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (currentSort === 'name-desc') {
        filtered.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      }
      
      return filtered;
    }
    
    function getFilteredFigures()  { return applyFiltersAndSort(figureItems); }
    function getFilteredVariants() { return applyFiltersAndSort(variantItems); }
    function getFilteredExtras()   { return applyFiltersAndSort(extraItems); }
    function getFilteredInserts()  { return applyFiltersAndSort(insertItems); }
    function getFilteredSeries()   { return applyFiltersAndSort(fullSeriesItems); }
    
    // ===== НЕДАВНО ДОБАВЛЕННОЕ =====
    function getRecentItems() {
      let all = [
        ...figureItems,
        ...variantItems,
        ...extraItems,
        ...insertItems,
        ...fullSeriesItems
      ];
      
      // Сортируем по дате выставления — новые первыми
      all.sort((a, b) => {
        const da = a.forsale_date || a.date_added || '';
        const db = b.forsale_date || b.date_added || '';
        if (db !== da) return db.localeCompare(da);
        return (forsaleIndexOrder[a.id] ?? 99999) - (forsaleIndexOrder[b.id] ?? 99999);
      });
      
      return all.slice(0, CONFIG.RECENT_COUNT);
    }
    
    // ===== ПАГИНАЦИЯ =====
    function renderPagination(totalItems, currentPage, itemsPerPage, type) {
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      if (totalPages <= 1) return null;
      
      const container = document.createElement('div');
      container.className = 'pagination';
      
      const prevBtn = document.createElement('button');
      prevBtn.className = 'page-btn';
      prevBtn.textContent = '‹';
      prevBtn.disabled = currentPage <= 1;
      prevBtn.onclick = () => {
        const pageMap = {
          'figures': () => figuresPage = Math.max(1, figuresPage - 1),
          'inserts': () => insertsPage = Math.max(1, insertsPage - 1),
          'series':  () => seriesPage  = Math.max(1, seriesPage  - 1)
        };
        if (pageMap[type]) pageMap[type]();
        renderItems();
      };
      container.appendChild(prevBtn);
      
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + 4);
      if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.onclick = () => {
          const pageMap = {
            'figures': () => figuresPage = i,
            'inserts': () => insertsPage = i,
            'series':  () => seriesPage  = i
          };
          if (pageMap[type]) pageMap[type]();
          renderItems();
        };
        container.appendChild(btn);
      }
      
      const nextBtn = document.createElement('button');
      nextBtn.className = 'page-btn';
      nextBtn.textContent = '›';
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.onclick = () => {
        const pageMap = {
          'figures': () => figuresPage = Math.min(totalPages, figuresPage + 1),
          'inserts': () => insertsPage = Math.min(totalPages, insertsPage + 1),
          'series':  () => seriesPage  = Math.min(totalPages, seriesPage  + 1)
        };
        if (pageMap[type]) pageMap[type]();
        renderItems();
      };
      container.appendChild(nextBtn);
      
      return container;
    }
    
    // ===== КАРТОЧКА ТОВАРА =====
    function createItemCard(item) {
      const div = document.createElement('div');
      div.className = 'forsale-item-card';
      if (item.type === 'full') div.classList.add('full-series-card');
      if (item.type === 'single') div.classList.add('single-figure-card');
      
      const manufacturerName = manufacturers[item.manufacturer]?.[currentLang] || item.manufacturer;
      
      const typeLabels = {
        'figure': currentLang === 'ru' ? 'Фигурка' : 'Figure',
        'variant': currentLang === 'ru' ? 'Вариант' : 'Variant',
        'extra': currentLang === 'ru' ? 'Доп' : 'Extra',
        'insert': currentLang === 'ru' ? 'Вкладыш' : 'Insert',
        'full': currentLang === 'ru' ? 'Полная серия' : 'Full series',
        'single': currentLang === 'ru' ? 'Без серии' : 'No series'
      };
      
      const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
      
      // ===== ПРАВИЛЬНАЯ ССЫЛКА ПО ТИПУ =====
      let linkUrl;
      if (item.type === 'full') {
        linkUrl = `lot.html?id=${encodeURIComponent(item.seriesId)}`;
      } else if (item.type === 'single') {
        linkUrl = `single-figure.html?id=${encodeURIComponent(item.id)}&manufacturer=${encodeURIComponent(item.manufacturer)}`;
      } else {
        linkUrl = `figure.html?series=${encodeURIComponent(item.seriesId)}&fig=${encodeURIComponent(item.id)}`;
      }
      
      // ===== БЛОК СЕРИИ =====
      const seriesBlockHtml = item.type === 'single'
        ? `
          <div class="forsale-item-series">
            <span style="color:var(--muted);font-style:italic;">
              ${currentLang === 'ru' ? 'Без серии' : 'No series'}
            </span>
            <div class="forsale-item-manufacturer">
              <a href="forsale.html?manufacturer=${encodeURIComponent(item.manufacturer)}">${escapeHtml(manufacturerName)}</a>
            </div>
          </div>
        `
        : `
          <div class="forsale-item-series">
            <a href="series.html?id=${encodeURIComponent(item.seriesId)}">${escapeHtml(item.seriesName || '')}</a>
            <span style="margin:0 4px;">·</span>
            ${escapeHtml(item.seriesYear || '')}
            <div class="forsale-item-manufacturer">
              <a href="forsale.html?manufacturer=${encodeURIComponent(item.manufacturer)}">${escapeHtml(manufacturerName)}</a>
            </div>
          </div>
        `;
      
      div.innerHTML = `
        <a href="${linkUrl}">
          <img src="${imageUrl}" alt="${escapeHtml(item.name || '')}" loading="lazy" onerror="this.src='images/placeholder.svg'">
        </a>
        <div class="forsale-item-body">
          <div class="forsale-item-header">
            <span class="forsale-item-name">${escapeHtml(item.name || '')}</span>
          </div>
          <div class="forsale-item-tags">
            <span class="tag tag-primary">${escapeHtml(typeLabels[item.type] || item.type)}</span>
            ${item.forsale && item.code 
              ? `<span class="tag tag-code">${escapeHtml(item.code)}</span>` 
              : `<span class="tag tag-code" style="visibility: hidden;">—</span>`}
            ${item.forsale2 && item.code2 
              ? `<span class="tag tag-code tag-code2" style="background:#dbeafe; color:#1e40af;">${escapeHtml(item.code2)}</span>` 
              : `<span class="tag tag-code" style="visibility: hidden;">—</span>`}
            ${item.condition ? `<span class="tag tag-condition">⚠️ ${escapeHtml(item.condition)}</span>` : ''}
          </div>
          ${seriesBlockHtml}
        </div>
      `;
      
      return div;
    }
    
    // ===== ФИЛЬТРЫ ПРОИЗВОДИТЕЛЕЙ =====
    const filterGroup = document.getElementById('forsaleFilterGroup') || document.querySelector('.filter-group');
    if (filterGroup) {
      const uniqueMans = [...new Set(allItems.map(i => i.manufacturer))];
      const sortedMans = manufacturerOrder.filter(m => uniqueMans.includes(m));
      
      filterGroup.innerHTML = '';
      
      const allBtn = document.createElement('button');
      allBtn.className = 'filter-btn' + (currentManufacturer === 'all' ? ' active' : '');
      allBtn.dataset.filter = 'all';
      allBtn.textContent = currentLang === 'ru' ? 'Все' : 'All';
      filterGroup.appendChild(allBtn);
      
      sortedMans.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        const btn = document.createElement('button');
        btn.className = 'filter-btn' + (currentManufacturer === m ? ' active' : '');
        btn.dataset.filter = m;
        btn.textContent = displayName;
        filterGroup.appendChild(btn);
      });
      
      filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
          filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentManufacturer = btn.dataset.filter;
          filterState.forsale.manufacturer = currentManufacturer;
          saveFilterState(filterState);
          figuresPage = 1; insertsPage = 1; seriesPage = 1;
          renderItems();
        };
      });
    }
    
    // ===== РЕНДЕР =====
    function renderItems() {
      const figures = getFilteredFigures();
      const variants = getFilteredVariants();
      const extras = getFilteredExtras();
      const inserts = getFilteredInserts();
      const series = getFilteredSeries();
      const recent = getRecentItems();
      
      // ===== ОБЩИЙ СПИСОК: фигурки (вкл. single) + варианты + допы =====
      const mainItems = [...figures, ...variants, ...extras];
      
      const totalFigures = document.getElementById('totalFiguresForSale');
      const totalSeries = document.getElementById('totalSeriesForSale');
      if (totalFigures) totalFigures.textContent = mainItems.length + inserts.length;
      if (totalSeries) totalSeries.textContent = series.length;
      
      grid.innerHTML = '';
      
      // ===== ОСНОВНОЙ РАЗДЕЛ: ТОВАРЫ =====
      if (mainItems.length > 0) {
        const totalPages = Math.ceil(mainItems.length / CONFIG.ITEMS_PER_PAGE);
        if (figuresPage > totalPages) figuresPage = totalPages || 1;
        const start = (figuresPage - 1) * CONFIG.ITEMS_PER_PAGE;
        const end = start + CONFIG.ITEMS_PER_PAGE;
        const paginated = mainItems.slice(start, end);
        
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `📦 ${currentLang === 'ru' ? 'Товары' : 'Items'} <span class="badge">${mainItems.length}</span>`;
        grid.appendChild(divider);
        paginated.forEach(item => grid.appendChild(createItemCard(item)));
        
        if (totalPages > 1) {
          const pag = renderPagination(mainItems.length, figuresPage, CONFIG.ITEMS_PER_PAGE, 'figures');
          if (pag) grid.appendChild(pag);
        }
      }
      
      // ===== ВКЛАДЫШИ (отдельный раздел) =====
      if (inserts.length > 0) {
        const totalPages = Math.ceil(inserts.length / CONFIG.ITEMS_PER_PAGE);
        if (insertsPage > totalPages) insertsPage = totalPages || 1;
        const start = (insertsPage - 1) * CONFIG.ITEMS_PER_PAGE;
        const end = start + CONFIG.ITEMS_PER_PAGE;
        const paginated = inserts.slice(start, end);
        
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `📄 ${currentLang === 'ru' ? 'Вкладыши' : 'Inserts'} <span class="badge">${inserts.length}</span>`;
        grid.appendChild(divider);
        paginated.forEach(item => grid.appendChild(createItemCard(item)));
        
        if (totalPages > 1) {
          const pag = renderPagination(inserts.length, insertsPage, CONFIG.ITEMS_PER_PAGE, 'inserts');
          if (pag) grid.appendChild(pag);
        }
      }
      
      // ===== ПОЛНЫЕ СЕРИИ (отдельный раздел) =====
      if (series.length > 0) {
        const totalPages = Math.ceil(series.length / CONFIG.ITEMS_PER_PAGE);
        if (seriesPage > totalPages) seriesPage = totalPages || 1;
        const start = (seriesPage - 1) * CONFIG.ITEMS_PER_PAGE;
        const end = start + CONFIG.ITEMS_PER_PAGE;
        const paginated = series.slice(start, end);
        
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `📚 ${currentLang === 'ru' ? 'Полные серии' : 'Full series'} <span class="badge">${series.length}</span>`;
        grid.appendChild(divider);
        paginated.forEach(item => grid.appendChild(createItemCard(item)));
        
        if (totalPages > 1) {
          const pag = renderPagination(series.length, seriesPage, CONFIG.ITEMS_PER_PAGE, 'series');
          if (pag) grid.appendChild(pag);
        }
      }
      
      // ===== НЕДАВНО ДОБАВЛЕННОЕ =====
      // Показываем ТОЛЬКО когда нет поиска и производитель "все"
      const showRecent = !currentSearch && currentManufacturer === 'all';
      
      if (showRecent && recent.length > 0) {
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `🆕 ${currentLang === 'ru' ? 'Недавно добавленное' : 'Recently added'}`;
        grid.appendChild(divider);
        recent.forEach(item => grid.appendChild(createItemCard(item)));
      }
      
      // ===== ЕСЛИ НИЧЕГО НЕТ =====
      if (mainItems.length === 0 && inserts.length === 0 && series.length === 0 && recent.length === 0) {
        grid.innerHTML = '<p class="empty-message">' + (currentLang === 'ru' ? 'Нет товаров в продаже' : 'No items for sale') + '</p>';
      }
    }
    
    renderItems();
  } catch(error) {
    console.error('Ошибка инициализации for sale:', error);
    showError('Не удалось загрузить товары');
    grid.innerHTML = `<p class="error-message">❌ Ошибка загрузки товаров. Попробуйте обновить страницу.</p>`;
  }
}

// ===== МОЙ ПОИСК (WANTED) =====
async function initWanted() {
  const grid = document.getElementById("wantedGrid");
  if (!grid) return;
  
  try {
    await loadManufacturers();
    const manufacturers = await loadManufacturers();
    let currentLang = localStorage.getItem("lang") || "ru";
    
    // ===== ЗАГРУЗКА ЧЕРЕЗ WANTED.JSON =====
    const allItems = await loadWanted();
    
    // Порядок в wanted.json (для сортировки «как в файле»)
    const wantedIndexOrder = {};
    allItems.forEach((item, i) => { wantedIndexOrder[item.id] = i; });
    
    // Разбиваем по типам
    let figureItems = [];       // figure + single
    let extraItems = [];
    let insertItems = [];
    let variantItems = [];
    
    allItems.forEach(item => {
      const mapped = {
        id: item.figure_id || item.id,
        seriesId: item.series_id || null,
        name: (currentLang === 'en' && item.name_en) ? item.name_en : item.name_ru,
        name_en: item.name_en || '',
        image: item.image,
        seriesName: (currentLang === 'en' && item.series_name_en) ? item.series_name_en : item.series_name_ru,
        seriesName_en: item.series_name_en || '',
        seriesName_ru: item.series_name_ru || '',
        seriesYear: item.year || '',
        manufacturer: item.manufacturer,
        type: item.type,
        code: item.code || ''
      };
      
      if (item.type === 'figure' || item.type === 'single') figureItems.push(mapped);
      else if (item.type === 'variant') variantItems.push(mapped);
      else if (item.type === 'extra') extraItems.push(mapped);
      else if (item.type === 'insert') insertItems.push(mapped);
    });
    
    let currentManufacturer = filterState.wanted?.manufacturer || 'all';
    let currentType = filterState.wanted?.type || 'all';
    let currentYear = filterState.wanted?.year || 'all';
    let currentSearch = filterState.wanted?.search || '';
    let currentSort = filterState.wanted?.sort || 'date-desc';
    
    let figuresPage = 1, insertsPage = 1, seriesPage = 1;
    
    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");
    
    if (searchInput) {
      searchInput.value = currentSearch;
      searchInput.oninput = debounce((e) => {
        currentSearch = e.target.value.toLowerCase();
        if (!filterState.wanted) filterState.wanted = {};
        filterState.wanted.search = currentSearch;
        saveFilterState(filterState);
        figuresPage = 1; insertsPage = 1; seriesPage = 1;
        renderItems();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    if (sortSelect) {
      sortSelect.value = currentSort;
      sortSelect.onchange = () => {
        currentSort = sortSelect.value;
        if (!filterState.wanted) filterState.wanted = {};
        filterState.wanted.sort = currentSort;
        saveFilterState(filterState);
        figuresPage = 1; insertsPage = 1; seriesPage = 1;
        renderItems();
      };
    }
    
    // ===== УНИКАЛЬНЫЕ ГОДЫ ДЛЯ ФИЛЬТРА =====
    const uniqueYears = [...new Set(allItems.map(i => i.year).filter(Boolean))].sort((a, b) => b - a);
    
    // ===== ФИЛЬТРЫ =====
    function buildFilters() {
      const filterGroup = document.getElementById('wantedFilterGroup');
      if (!filterGroup) return;
      
      const uniqueMans = [...new Set(allItems.map(i => i.manufacturer).filter(Boolean))];
      const sortedMans = manufacturerOrder.filter(m => uniqueMans.includes(m));
      
      filterGroup.innerHTML = '';
      
      const allBtn = document.createElement('button');
      allBtn.className = 'filter-btn' + (currentManufacturer === 'all' ? ' active' : '');
      allBtn.dataset.filter = 'all';
      allBtn.textContent = currentLang === 'ru' ? 'Все' : 'All';
      filterGroup.appendChild(allBtn);
      
      sortedMans.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        const btn = document.createElement('button');
        btn.className = 'filter-btn' + (currentManufacturer === m ? ' active' : '');
        btn.dataset.filter = m;
        btn.textContent = displayName;
        filterGroup.appendChild(btn);
      });
      
      filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
          filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentManufacturer = btn.dataset.filter;
          if (!filterState.wanted) filterState.wanted = {};
          filterState.wanted.manufacturer = currentManufacturer;
          saveFilterState(filterState);
          figuresPage = 1; insertsPage = 1; seriesPage = 1;
          renderItems();
        };
      });
    }
    
    // ===== ФИЛЬТР + СОРТИРОВКА =====
    function applyFiltersAndSort(items) {
      let filtered = [...items];
      
      if (currentManufacturer !== 'all') {
        filtered = filtered.filter(i => i.manufacturer === currentManufacturer);
      }
      
      if (currentYear !== 'all') {
        filtered = filtered.filter(i => String(i.seriesYear) === String(currentYear));
      }
      
      if (currentSearch) {
        const query = currentSearch.toLowerCase();
        filtered = filtered.filter(i =>
          (i.name || '').toLowerCase().includes(query) ||
          (i.name_en || '').toLowerCase().includes(query) ||
          (i.seriesName || '').toLowerCase().includes(query) ||
          (i.seriesName_en || '').toLowerCase().includes(query) ||
          (i.code && i.code.toLowerCase().includes(query)) ||
          (i.code2 && i.code2.toLowerCase().includes(query)) || // ← Поиск по Коду 2
          (i.seriesYear && String(i.seriesYear).includes(query))
        );
      }
      
      // ===== СОРТИРОВКА =====
      if (currentSort === 'date-desc') {
        filtered.sort((a, b) => (wantedIndexOrder[a.id] ?? 99999) - (wantedIndexOrder[b.id] ?? 99999));
      } else if (currentSort === 'date-asc') {
        filtered.sort((a, b) => (wantedIndexOrder[b.id] ?? -1) - (wantedIndexOrder[a.id] ?? -1));
      } else if (currentSort === 'year') {
        filtered.sort((a, b) => (a.seriesYear || 0) - (b.seriesYear || 0));
      } else if (currentSort === 'year-desc') {
        filtered.sort((a, b) => (b.seriesYear || 0) - (a.seriesYear || 0));
      } else if (currentSort === 'name') {
        filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (currentSort === 'name-desc') {
        filtered.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      }
      
      return filtered;
    }
    
    function getFilteredFigures()  { return applyFiltersAndSort(figureItems); }
    function getFilteredVariants() { return applyFiltersAndSort(variantItems); }
    function getFilteredExtras()   { return applyFiltersAndSort(extraItems); }
    function getFilteredInserts()  { return applyFiltersAndSort(insertItems); }
    
    // ===== ПАГИНАЦИЯ =====
    function renderPagination(totalItems, currentPage, itemsPerPage, type) {
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      if (totalPages <= 1) return null;
      
      const container = document.createElement('div');
      container.className = 'pagination';
      
      const prevBtn = document.createElement('button');
      prevBtn.className = 'page-btn';
      prevBtn.textContent = '‹';
      prevBtn.disabled = currentPage <= 1;
      prevBtn.onclick = () => {
        const pageMap = {
          'figures': () => figuresPage = Math.max(1, figuresPage - 1),
          'inserts': () => insertsPage = Math.max(1, insertsPage - 1),
          'series':  () => seriesPage  = Math.max(1, seriesPage  - 1)
        };
        if (pageMap[type]) pageMap[type]();
        renderItems();
      };
      container.appendChild(prevBtn);
      
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + 4);
      if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.onclick = () => {
          const pageMap = {
            'figures': () => figuresPage = i,
            'inserts': () => insertsPage = i,
            'series':  () => seriesPage  = i
          };
          if (pageMap[type]) pageMap[type]();
          renderItems();
        };
        container.appendChild(btn);
      }
      
      const nextBtn = document.createElement('button');
      nextBtn.className = 'page-btn';
      nextBtn.textContent = '›';
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.onclick = () => {
        const pageMap = {
          'figures': () => figuresPage = Math.min(totalPages, figuresPage + 1),
          'inserts': () => insertsPage = Math.min(totalPages, insertsPage + 1),
          'series':  () => seriesPage  = Math.min(totalPages, seriesPage  + 1)
        };
        if (pageMap[type]) pageMap[type]();
        renderItems();
      };
      container.appendChild(nextBtn);
      
      return container;
    }
    
    // ===== КАРТОЧКА ТОВАРА =====
    function createItemCard(item) {
      const div = document.createElement('div');
      div.className = 'forsale-item-card';
      if (item.type === 'single') div.classList.add('single-figure-card');
      
      const manufacturerName = manufacturers[item.manufacturer]?.[currentLang] || item.manufacturer;
      
      const typeLabels = {
        'figure': currentLang === 'ru' ? 'Фигурка' : 'Figure',
        'variant': currentLang === 'ru' ? 'Вариант' : 'Variant',
        'extra': currentLang === 'ru' ? 'Доп' : 'Extra',
        'insert': currentLang === 'ru' ? 'Вкладыш' : 'Insert',
        'single': currentLang === 'ru' ? 'Без серии' : 'No series'
      };
      
      const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
      
      // ===== ССЫЛКА ПО ТИПУ =====
      let linkUrl;
      if (item.type === 'single') {
        linkUrl = `single-figure.html?id=${encodeURIComponent(item.id)}&manufacturer=${encodeURIComponent(item.manufacturer)}`;
      } else {
        linkUrl = `figure.html?series=${encodeURIComponent(item.seriesId)}&fig=${encodeURIComponent(item.id)}`;
      }
      
      // ===== БЛОК СЕРИИ =====
      const seriesBlockHtml = item.type === 'single'
        ? `
          <div class="forsale-item-series">
            <span style="color:var(--muted);font-style:italic;">
              ${currentLang === 'ru' ? 'Без серии' : 'No series'}
            </span>
            <div class="forsale-item-manufacturer">
              <a href="wanted.html?manufacturer=${encodeURIComponent(item.manufacturer)}">${escapeHtml(manufacturerName)}</a>
            </div>
          </div>
        `
        : `
          <div class="forsale-item-series">
            <a href="series.html?id=${encodeURIComponent(item.seriesId)}">${escapeHtml(item.seriesName || '')}</a>
            <span style="margin:0 4px;">·</span>
            ${escapeHtml(item.seriesYear || '')}
            <div class="forsale-item-manufacturer">
              <a href="wanted.html?manufacturer=${encodeURIComponent(item.manufacturer)}">${escapeHtml(manufacturerName)}</a>
            </div>
          </div>
        `;
      
      div.innerHTML = `
        <a href="${linkUrl}">
          <img src="${imageUrl}" alt="${escapeHtml(item.name || '')}" loading="lazy" onerror="this.src='images/placeholder.svg'">
        </a>
        <div class="forsale-item-body">
          <div class="forsale-item-header">
            <span class="forsale-item-name">${escapeHtml(item.name || '')}</span>
          </div>
          <div class="forsale-item-tags">
            <span class="tag tag-primary">${escapeHtml(typeLabels[item.type] || item.type)}</span>
            ${item.code ? `<span class="tag tag-code">${escapeHtml(item.code)}</span>` : ''}
          </div>
          ${seriesBlockHtml}
        </div>
      `;
      
      return div;
    }
    
    // ===== РЕНДЕР =====
    function renderItems() {
      const figures = getFilteredFigures();
      const variants = getFilteredVariants();
      const extras = getFilteredExtras();
      const inserts = getFilteredInserts();
      
      // ===== ОБЩИЙ СПИСОК: фигурки (вкл. single) + варианты + допы =====
      const mainItems = [...figures, ...variants, ...extras];
      
      const totalFigures = document.getElementById('totalWantedFigures');
      const totalSeries = document.getElementById('totalWantedSeries');
      if (totalFigures) totalFigures.textContent = mainItems.length + inserts.length;
      
      // Считаем уникальные серии
      const uniqueSeriesIds = new Set();
      mainItems.forEach(i => { if (i.seriesId) uniqueSeriesIds.add(i.seriesId); });
      if (totalSeries) totalSeries.textContent = uniqueSeriesIds.size;
      
      grid.innerHTML = '';
      
      // ===== ОСНОВНОЙ РАЗДЕЛ: ФИГУРКИ/ВАРИАНТЫ/ДОПЫ =====
      if (mainItems.length > 0) {
        const totalPages = Math.ceil(mainItems.length / CONFIG.ITEMS_PER_PAGE);
        if (figuresPage > totalPages) figuresPage = totalPages || 1;
        const start = (figuresPage - 1) * CONFIG.ITEMS_PER_PAGE;
        const end = start + CONFIG.ITEMS_PER_PAGE;
        const paginated = mainItems.slice(start, end);
        
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `🔍 ${currentLang === 'ru' ? 'Ищу' : 'Wanted'} <span class="badge">${mainItems.length}</span>`;
        grid.appendChild(divider);
        paginated.forEach(item => grid.appendChild(createItemCard(item)));
        
        if (totalPages > 1) {
          const pag = renderPagination(mainItems.length, figuresPage, CONFIG.ITEMS_PER_PAGE, 'figures');
          if (pag) grid.appendChild(pag);
        }
      }
      
      // ===== ВКЛАДЫШИ (отдельный раздел) =====
      if (inserts.length > 0) {
        const totalPages = Math.ceil(inserts.length / CONFIG.ITEMS_PER_PAGE);
        if (insertsPage > totalPages) insertsPage = totalPages || 1;
        const start = (insertsPage - 1) * CONFIG.ITEMS_PER_PAGE;
        const end = start + CONFIG.ITEMS_PER_PAGE;
        const paginated = inserts.slice(start, end);
        
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        divider.innerHTML = `📄 ${currentLang === 'ru' ? 'Вкладыши' : 'Inserts'} <span class="badge">${inserts.length}</span>`;
        grid.appendChild(divider);
        paginated.forEach(item => grid.appendChild(createItemCard(item)));
        
        if (totalPages > 1) {
          const pag = renderPagination(inserts.length, insertsPage, CONFIG.ITEMS_PER_PAGE, 'inserts');
          if (pag) grid.appendChild(pag);
        }
      }
      
      // ===== ЕСЛИ НИЧЕГО НЕТ =====
      if (mainItems.length === 0 && inserts.length === 0) {
        grid.innerHTML = '<p class="empty-message">' + (currentLang === 'ru' ? 'Список поиска пуст' : 'Wanted list is empty') + '</p>';
      }
    }
    
    buildFilters();
    renderItems();
  } catch(error) {
    console.error('Ошибка инициализации wanted:', error);
    showError('Не удалось загрузить список поиска');
    grid.innerHTML = `<p class="error-message">❌ Ошибка загрузки списка. Попробуйте обновить страницу.</p>`;
  }
}

// ===== СТРАНИЦА ЛОТА =====
async function initLot() {
  const container = document.getElementById("lotContainer");
  if (!container) return;

  const urlParams = new URLSearchParams(location.search);
  const seriesId = urlParams.get('id');

  if (!seriesId) {
    container.innerHTML = '<p class="error-message">❌ Лот не найден</p>';
    return;
  }

  try {
    const series = await loadSeriesById(seriesId);
    if (!series || series.visible === false) {
      container.innerHTML = '<p class="error-message">❌ Серия не найдена</p>';
      return;
    }

    if (!series.fullSeriesForSale) {
      container.innerHTML = '<p class="error-message">❌ Эта серия не продаётся целиком</p>';
      return;
    }

    const currentLang = localStorage.getItem("lang") || "ru";
    const manufacturers = await loadManufacturers();

    const name = currentLang === 'en' && series.name_en ? series.name_en : series.name;
    
    const description = currentLang === 'en' 
        ? (series.fullSeriesDescription_en || series.description_en || series.description || "")
        : (series.fullSeriesDescription || series.description || "");
    
    const manufacturerName = manufacturers[series.manufacturer]?.[currentLang] || series.manufacturer;
    const coverUrl = series.cover ? `${BASE_URL}/${series.cover}` : 'images/placeholder.svg';

    const price = currentLang === 'en' 
        ? (series.fullSeriesPrice_en || series.fullSeriesPrice || '')
        : (series.fullSeriesPrice || '');
    
    const avitoLink = series.fullSeriesAvito || '#';
    
    const condition = currentLang === 'en' 
        ? (series.fullSeriesCondition_en || '')
        : (series.fullSeriesCondition || '');
    
    const dateAdded = series.fullSeriesDateAdded 
        ? new Date(series.fullSeriesDateAdded).toLocaleDateString() 
        : '';

    // Для lot.html — только обложка, без листания
    const coverFull = series.cover ? `${BASE_URL}/${series.cover}` : 'images/placeholder.svg';
    window.seriesGalleryImages = [coverFull];
    window.seriesGalleryTitles = [name];

    const mainImageSrc = coverFull;
    const mainImageIndex = 0;

    // ===== БЛОК ПРОДАЖИ =====
    let saleBlockHtml = '';
    if (avitoLink && avitoLink !== '#') {
      saleBlockHtml = `
        <a href="${escapeHtml(avitoLink)}" class="figure-btn figure-btn-buy" target="_blank" rel="noopener noreferrer">
          🛒 ${currentLang === 'ru' ? 'Купить' : 'Buy'}${price ? ' · ' + escapeHtml(price) : ''}
        </a>
      `;
    } else {
      saleBlockHtml = `
        <span class="figure-btn figure-btn-disabled">
          🛒 ${currentLang === 'ru' ? 'В продаже, ссылки нет' : 'For sale, no link'}
        </span>
      `;
    }

    // ===== ПРАВАЯ КОЛОНКА: состояние + описание =====
    let descriptionBlockHtml = '';
    if (condition) {
      descriptionBlockHtml += `
        <div class="figure-condition">
          <span class="condition-icon">⚠️</span>
          <span class="condition-text">${escapeHtml(condition)}</span>
        </div>
      `;
    }
    if (description) {
      descriptionBlockHtml += `
        <div class="figure-description">
          <p>${escapeHtml(description).replace(/&lt;br&gt;/g, '<br>')}</p>
        </div>
      `;
    }

    // ===== РЕНДЕР (новая структура) =====
    container.innerHTML = `
      <div class="figure-container lot-page">
        <h1 class="figure-title">${escapeHtml(name)}</h1>
        <div class="figure-content">
          <div class="figure-left">
            <div class="figure-image-wrapper">
              <img src="${escapeHtml(mainImageSrc)}" 
                   alt="${escapeHtml(name)}" 
                   class="figure-image" 
                   onclick="openLightbox(0, window.seriesGalleryImages || [], window.seriesGalleryTitles || [])" 
                   onerror="this.src='images/placeholder.svg'">
              <div class="figure-type-badge">📦 ${currentLang === 'ru' ? 'Полная серия' : 'Full series'}</div>
            </div>
            
            <div class="figure-sale-block">
              ${saleBlockHtml}
            </div>
          </div>
          
          <div class="figure-info">
            <div class="figure-meta">
              <div class="figure-meta-item">
                <span class="meta-icon">🏷️</span>
                <a href="forsale.html?manufacturer=${escapeHtml(series.manufacturer)}" class="meta-link">${escapeHtml(manufacturerName)}</a>
              </div>
              <div class="figure-meta-item">
                <span class="meta-icon">📅</span>
                <span>${escapeHtml(series.year)}</span>
              </div>
              <div class="figure-meta-item">
                <span class="meta-icon">📚</span>
                <a href="series.html?id=${escapeHtml(series.id)}" class="meta-link">${currentLang === 'ru' ? 'Страница серии' : 'Series page'}</a>
              </div>
              ${price ? `<div class="figure-meta-item">
                <span class="meta-icon">💰</span>
                <span style="font-weight:700;color:var(--primary)">${escapeHtml(price)}</span>
              </div>` : ''}
              ${dateAdded ? `<div class="figure-meta-item">
                <span class="meta-icon">📆</span>
                <span>${currentLang === 'ru' ? 'Добавлено' : 'Added'}: ${escapeHtml(dateAdded)}</span>
              </div>` : ''}
            </div>
            
            ${descriptionBlockHtml}
          </div>
        </div>
      </div>
    `;

    const mainElement = document.querySelector('main');
    if (mainElement) {
      mainElement.classList.add('lot-page');
    }

    applyTranslations();
  } catch (error) {
    console.error('Ошибка загрузки лота:', error);
    container.innerHTML = '<p class="error-message">❌ Ошибка загрузки лота</p>';
  }
}

// ===== SERIES PAGE =====
async function initSeries() {
  const box = document.getElementById("seriesContainer");
  if (!box) return;
  
  const id = new URLSearchParams(location.search).get("id");
  
  if (!id) {
    box.innerHTML = `
      <div class="error-message">
        <p>❌ Серия не указана</p>
        <button class="back-button" onclick="history.back()" style="margin-top: 20px;">← Вернуться назад</button>
      </div>
    `;
    return;
  }
  
  try {
    const s = await loadSeriesById(id);
    
    if (!s || s.visible === false) {
      box.innerHTML = `
        <div class="error-message">
          <p>❌ Серия "${escapeHtml(id)}" не найдена или скрыта</p>
          <button class="back-button" onclick="history.back()" style="margin-top: 20px;">← Вернуться назад</button>
        </div>
      `;
      return;
    }
    
    const manufacturers = await loadManufacturers();
    const currentLang = localStorage.getItem("lang") || "ru";
    const name = currentLang === 'en' && s.name_en ? s.name_en : s.name;
    const description = currentLang === 'en' && s.description_en ? s.description_en : (s.description || "Описание отсутствует");
    const manufacturerName = manufacturers[s.manufacturer]?.[currentLang] || s.manufacturer;
    
    // ===== Карта кодов: сколько раз встречается каждый код =====
    window.__codeCounts = {};
    try {
      const countsRes = await fetch(`${BASE_URL}/data/code-counts.json`);
      if (countsRes.ok) {
        window.__codeCounts = await countsRes.json();
      }
    } catch (e) {
      console.warn('Не удалось загрузить code-counts.json:', e);
    }
    
    const coverUrl = s.cover ? `${BASE_URL}/${s.cover}` : 'images/placeholder.svg';
    
    const allImages = [];
    const allTitles = [];

    function pushItems(arr, defaultType) {
      (arr || []).forEach(item => {
        allImages.push(item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg');
        const n = (currentLang === 'en' && item.name_en) ? item.name_en : (item.name || '');
        const code = item.code || '';
        
        // Передаем объект с названием и кодом
        if (isDefaultName(item, defaultType)) {
          allTitles.push({ title: '', code: code });
        } else {
          allTitles.push({ title: n, code: code });
        }
      });
    }
    pushItems(s.figures, 'figure');
    pushItems(s.extras, 'extra');
    pushItems(s.variants, 'variant');
    pushItems(s.inserts, 'insert');
    pushItems(s.other, 'other');

    window.seriesGalleryImages = allImages;
    window.seriesGalleryTitles = allTitles;

// ===== СВЯЗКА ФИГУРКА/ДОП/ВАРИАНТ ↔ ВКЛАДЫШ =====
const linkedIndexes = {};

// Порядок в общей галерее: figures → extras → variants → inserts
// Собираем «источники» в том же порядке, что и pushItems()
const sourceGroups = [
  { items: s.figures  || [], offset: 0 },
  { items: s.extras   || [], offset: (s.figures  || []).length },
  { items: s.variants || [], offset: (s.figures  || []).length + (s.extras || []).length }
];

// Вкладыши всегда идут после figures + extras + variants
const insertsOffset = (s.figures || []).length + (s.extras || []).length + (s.variants || []).length;

sourceGroups.forEach(group => {
  group.items.forEach((item, idx) => {
    if (!item.code || !item.code.trim()) return;

    const codeClean = item.code.trim().toLowerCase();
    const insertIdx = (s.inserts || []).findIndex(ins =>
      ins.code && ins.code.trim().toLowerCase() === codeClean
    );

    if (insertIdx !== -1) {
      const itemGalleryIdx = group.offset + idx;
      const insertGalleryIdx = insertsOffset + insertIdx;

      linkedIndexes[itemGalleryIdx] = insertGalleryIdx;
      linkedIndexes[insertGalleryIdx] = itemGalleryIdx;
    }
  });
});
window.seriesLinkedIndexes = linkedIndexes;
// =====================================
    
    const hasCollage = (s.figures && s.figures.length > 0) || 
                       (s.extras && s.extras.length > 0) || 
                       (s.variants && s.variants.length > 0);
    const hasForSale = 
      (s.figures && s.figures.some(f => f.forsale === true)) ||
      (s.extras && s.extras.some(e => e.forsale === true)) ||
      (s.variants && s.variants.some(v => v.forsale === true));
    
    const titleIcons = {
      figures: '📦', extras: '🎁', variants: '🎲', inserts: '📄', other: '📦'
    };
    const titleNames = {
      figures: { ru: 'Фигурки', en: 'Figures' },
      extras:  { ru: 'Допы',    en: 'Extras' },
      variants:{ ru: 'Варианты',en: 'Variants' },
      inserts: { ru: 'Вкладыши',en: 'Inserts' },
      other:   { ru: 'Прочее',  en: 'Other' }
    };

    function createContributorsBlock(contributors) {
      if (!contributors || contributors.length === 0) return '';
      const title = currentLang === 'ru' ? 'Благодарность:' : 'Acknowledgment:';
      const chips = contributors.map(c => {
        const tag = c.url ? 'a' : 'span';
        const attrs = c.url ? `href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer"` : '';
        const role = c.role ? `<span class="contributor-role">(${escapeHtml(c.role)})</span>` : '';
        return `<${tag} ${attrs} class="contributor-chip">
          <span>🏅</span>
          <span>${escapeHtml(c.name)}</span>
          ${role}
        </${tag}>`;
      }).join('');
      return `
        <div class="contributors-block">
          <div class="contributors-title-badge">${title}</div>
          <div class="contributors-list">${chips}</div>
        </div>
      `;
    }

    function createItemsList(items, type, startIndex) {
      if (!items || items.length === 0) return '';
      const info = titleNames[type] || titleNames.other;
      const icon = titleIcons[type] || '📦';
      const sectionTitle = currentLang === 'en' ? info.en : info.ru;

      return `
        <h2 class="series-section-title">
          <span class="section-icon">${icon}</span>
          <span>${sectionTitle}</span>
          <span class="section-count">${items.length}</span>
        </h2>
        <div class="figures-list">
          ${items.map((item, idx) => {
            const itemName = currentLang === 'en' && item.name_en ? item.name_en : item.name;
            const globalIndex = startIndex + idx;
            const itemCode = item.code || '';
            const itemCode2 = item.code2 || '';
            const safeName = escapeHtml(itemName);
            const safeId = escapeHtml(item.id || idx);
            const safeSeriesId = escapeHtml(s.id);
            const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';

            const hasDup = itemCode && window.__codeCounts &&
                           (window.__codeCounts[itemCode.trim().toLowerCase()] >= 2);

            // ===== СВЯЗКА С ВКЛАДЫШЕМ =====
            const linkedInsertIndex = window.seriesLinkedIndexes
              ? window.seriesLinkedIndexes[globalIndex]
              : undefined;
            const hasLinkedInsert = linkedInsertIndex !== undefined && linkedInsertIndex !== null;
            const showInsertBtn = type !== 'inserts' && type !== 'other';
            const insertBtnLabel = currentLang === 'ru' ? 'Вкладыш' : 'BPZ';

            const insertBtnHtml = showInsertBtn
              ? (hasLinkedInsert
                  ? `<button class="insert-btn"
                             onclick="openLightbox(${linkedInsertIndex}, window.seriesGalleryImages, window.seriesGalleryTitles)"
                             title="${insertBtnLabel}">${insertBtnLabel}</button>`
                  : `<button class="insert-btn insert-btn-disabled"
                             disabled
                             title="${currentLang === 'ru' ? 'Вкладыш отсутствует' : 'No insert'}">${insertBtnLabel}</button>`)
              : `<span class="figure-action-placeholder"></span>`;

            // ===== СТАТУСЫ (всегда все, неактивные — прозрачные) =====
            const statusIcon = (active, cls, title, emoji) => `
              <span class="status-icon ${cls}" title="${title}" style="${active ? '' : 'opacity: 0.15;'}">${emoji}</span>
            `;

            return `
              <div class="figure-item ${type !== 'inserts' ? (item.owned ? 'owned' : '') : ''} ${item.forsale ? 'forsale' : ''}">
                <div class="figure-top-row">
                  <div class="figure-number">${idx + 1}</div>
                  <div class="figure-name">${safeName}</div>
                </div>
                <div class="figure-photo-row">
                  <img src="${imageUrl}" alt="${safeName}" loading="lazy" onerror="this.src='images/placeholder.svg'" onclick="openLightbox(${globalIndex}, window.seriesGalleryImages, window.seriesGalleryTitles)" style="cursor:pointer">
                </div>
                <div class="figure-codes-row">
                  ${itemCode 
                    ? `<div class="figure-code copyable-code" data-code="${escapeHtml(itemCode)}" title="Нажмите, чтобы скопировать">${escapeHtml(itemCode)}</div>` 
                    : `<div class="figure-code" style="visibility: hidden;">—</div>`}
                  ${itemCode2 
                    ? `<div class="figure-code2 copyable-code" data-code="${escapeHtml(itemCode2)}" title="Нажмите, чтобы скопировать">${escapeHtml(itemCode2)}</div>` 
                    : `<div class="figure-code2" style="visibility: hidden;">—</div>`}
                </div>
                <div class="figure-status-row">
                  <div class="status-group">
                    ${statusIcon(item.forsale, 'status-forsale', currentLang === 'ru' ? 'В продаже' : 'For sale', '🛒')}
                    ${statusIcon(item.wanted, 'status-wanted', currentLang === 'ru' ? 'Ищу' : 'Wanted', '🔍')}
                    ${statusIcon(item.owned, 'status-owned', currentLang === 'ru' ? 'В коллекции' : 'In collection', '✅')}
                  </div>
                  <div class="status-group">
                    ${statusIcon(item.forsale2, 'status-forsale', currentLang === 'ru' ? 'Код 2 в продаже' : 'Code 2 for sale', '🛒')}
                    ${statusIcon(item.wanted2, 'status-wanted', currentLang === 'ru' ? 'Код 2 в поиске' : 'Code 2 wanted', '🔍')}
                    ${statusIcon(item.owned2, 'status-owned', currentLang === 'ru' ? 'Код 2 в коллекции' : 'Code 2 in collection', '✅')}
                  </div>
                </div>
                <div class="figure-actions-bottom">
                  <div class="figure-actions-left">
                    <button class="qr-btn" onclick="generateQRCode('${safeId}', '${safeSeriesId}', '${safeName.replace(/'/g, "\\'")}')" title="QR-код">📱</button>
                    ${insertBtnHtml}
                  </div>
                  <div class="figure-actions-right">
                    ${hasDup
                      ? `<a href="same-figures.html?code=${encodeURIComponent(itemCode)}" class="same-code-link" title="Найти все фигурки с этим кодом">🔗</a>`
                      : `<span class="figure-action-placeholder"></span>`}
                    ${item.forsale && item.avito
                      ? `<a href="${escapeHtml(item.avito)}" class="insert-btn buy-btn" target="_blank" rel="noopener noreferrer" title="Купить">🛒 Купить</a>`
                      : `<span class="figure-action-placeholder"></span>`}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    
    let figuresStartIndex = 0;
    let extrasStartIndex = s.figures?.length || 0;
    let variantsStartIndex = (s.figures?.length || 0) + (s.extras?.length || 0);
    let insertsStartIndex = (s.figures?.length || 0) + (s.extras?.length || 0) + (s.variants?.length || 0);
    let otherStartIndex = (s.figures?.length || 0) + (s.extras?.length || 0) + (s.variants?.length || 0) + (s.inserts?.length || 0);
    
    box.innerHTML = `
      <div class="series-header">
        <!-- ЛЕВАЯ КОЛОНКА: КАРТИНКА + QR -->
        <div class="series-cover-wrap" style="display: flex; flex-direction: column; height: 100%;">
          <img class="series-cover" src="${coverUrl}" alt="${escapeHtml(name)}" onerror="this.src='images/placeholder.svg'">
          
          <button class="qr-btn-series" style="margin-top: auto;" onclick="generateQRCode('series', '${escapeHtml(s.id)}', '${escapeHtml(name).replace(/'/g, "\\'")}', true)" data-i18n="qr_code_series">📱 QR-код серии</button>
        </div>

        <!-- ПРАВАЯ КОЛОНКА: ТЕКСТ + КНОПКА ПРОГРЕССА -->
        <div class="series-info" style="display: flex; flex-direction: column; height: 100%;">
          <h1>${escapeHtml(name)}</h1>
          <div class="series-meta">
            <a href="catalog.html?year=${escapeHtml(s.year)}" class="series-year-link">${escapeHtml(s.year)}</a>
            <span class="dot">·</span>
            <a href="catalog.html?manufacturer=${escapeHtml(s.manufacturer)}" class="series-manufacturer-link" data-manufacturer="${escapeHtml(s.manufacturer)}">${escapeHtml(manufacturerName)}</a>
          </div>
          <p>${escapeHtml(description)}</p>
          
          <!-- Кнопка прогресса прижата к низу (margin-top: auto) -->
          <div style="margin-top: auto; display: flex; justify-content: flex-end; padding-top: 15px;">
            <a href="collection-series.html?id=${encodeURIComponent(s.id)}" style="display: inline-flex; align-items: center; justify-content: center; background: var(--clay-mint); color: var(--clay-text); border: none; border-radius: 30px; box-shadow: 0 4px 0 var(--clay-mint-dark); font-size: 15px; font-weight: 700; padding: 12px 24px; text-decoration: none; cursor: pointer; transition: all 0.2s;">
              📊 ${currentLang === 'ru' ? 'Мой прогресс сбора' : 'My collection progress'}
            </a>
          </div>
        </div>
      </div>
      ${createItemsList(s.figures, 'figures', figuresStartIndex)}
      ${createItemsList(s.extras, 'extras', extrasStartIndex)}
      ${createItemsList(s.variants, 'variants', variantsStartIndex)}
      ${createItemsList(s.inserts, 'inserts', insertsStartIndex)}
      ${createItemsList(s.other, 'other', otherStartIndex)}
      
      ${createContributorsBlock(s.contributors)}
      
      ${hasCollage ? `
        <div class="collage-section">
          <button class="collage-download-btn" onclick="downloadCollage('${escapeHtml(s.id)}', '${escapeHtml(name).replace(/'/g, "\\'")}')">
            💾 ${currentLang === 'ru' ? 'Скачать чек-лист (JPG)' : 'Download checklist (JPG)'}
          </button>
          ${hasForSale ? `
            <button class="collage-download-btn collage-download-btn-sale" onclick="downloadCollage('${escapeHtml(s.id)}', '${escapeHtml(name).replace(/'/g, "\\'")}', true)">
              💰 ${currentLang === 'ru' ? 'Скачать чек-лист (на продажу)' : 'Download checklist (for sale)'}
            </button>
          ` : ''}
          <button class="collage-download-btn collage-download-btn-search" onclick="openWantedList('${escapeHtml(s.id)}')">
            🔍 ${currentLang === 'ru' ? 'Мой поиск' : 'My wanted list'}
          </button>
        </div>
      ` : ''}
      ${createVideosBlock(s.videos, currentLang)}
    `;
    
    setTimeout(() => {
      initZoomFeatures();
      applyTranslations();
    }, 100);
  } catch(error) {
    console.error('Ошибка загрузки серии:', error);
    showError('Не удалось загрузить серию');
    box.innerHTML = `
      <div class="error-message">
        <p>❌ Ошибка загрузки серии</p>
        <button class="back-button" onclick="history.back()" style="margin-top: 20px;">← Вернуться назад</button>
      </div>
    `;
  }
}

// ===== FIGURE PAGE =====
async function initFigure() {
  const container = document.getElementById("figureContainer");
  if (!container) return;
  
  const urlParams = new URLSearchParams(location.search);
  const seriesId = urlParams.get('series');
  const figureId = urlParams.get('fig');
  
  if (!seriesId || !figureId) {
    container.innerHTML = '<p class="error-message">Фигурка не найдена</p>';
    return;
  }
  
  try {
    const series = await loadSeriesById(seriesId);
    if (!series) {
      container.innerHTML = '<p class="error-message">Серия не найдена</p>';
      return;
    }
    
    let figure = null;
    let figureType = null;
    let figureNumber = null;
    
    const categories = ['figures', 'extras', 'variants', 'inserts', 'other'];
    for (const cat of categories) {
      if (!figure && series[cat]) {
        const idx = series[cat].findIndex(f => f.id === figureId);
        if (idx !== -1) {
          figure = series[cat][idx];
          figureType = cat;
          figureNumber = idx + 1;
          break;
        }
      }
    }
    
    if (!figure) {
      container.innerHTML = '<p class="error-message">Фигурка не найдена</p>';
      return;
    }
    
    const currentLang = localStorage.getItem("lang") || "ru";
    const manufacturers = await loadManufacturers();
    const manufacturerName = manufacturers[series.manufacturer]?.[currentLang] || series.manufacturer;
    const name = currentLang === 'en' && figure.name_en ? figure.name_en : figure.name;
    const seriesName = currentLang === 'en' && series.name_en ? series.name_en : series.name;
    
    const figureYear = series.year || '';
    
    const typeNames = {
      figures: { ru: 'Фигурка', en: 'Figure', icon: '🎎' },
      extras: { ru: 'Доп', en: 'Extra', icon: '🎁' },
      variants: { ru: 'Вариант', en: 'Variant', icon: '🎲' },
      inserts: { ru: 'Вкладыш', en: 'Insert', icon: '📄' },
      other: { ru: 'Прочее', en: 'Other', icon: '📦' }
    };
    
    const typeIcon = typeNames[figureType]?.icon || '🎎';
    const typeName = typeNames[figureType]?.[currentLang] || figureType;
    
    const allSeriesImages = [];
    const allTitles = [];

    function pushItems(arr, defaultType) {
      (arr || []).forEach(item => {
        allSeriesImages.push(item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg');
        const n = (currentLang === 'en' && item.name_en) ? item.name_en : (item.name || '');
        allTitles.push(isDefaultName(item, defaultType) ? '' : n);
      });
    }
    pushItems(series.figures, 'figure');
    pushItems(series.extras, 'extra');
    pushItems(series.variants, 'variant');
    pushItems(series.inserts, 'insert');
    pushItems(series.other, 'other');

    let imageIndex = allSeriesImages.findIndex(img => img === (figure.image ? `${BASE_URL}/${figure.image}` : 'images/placeholder.svg'));
    if (imageIndex === -1) imageIndex = 0;
    window.seriesGalleryImages = allSeriesImages;
    window.seriesGalleryTitles = allTitles;
    
    const imageUrl = figure.image ? `${BASE_URL}/${figure.image}` : 'images/placeholder.svg';
    
    // ===== БЛОК ПРОДАЖИ =====
    let saleBlockHtml = '';
    if (figure.forsale || figure.forsale2) {
      const avitoLink = figure.avito || '#';
      if (avitoLink && avitoLink !== '#') {
        saleBlockHtml = `
          <a href="${escapeHtml(avitoLink)}" class="figure-btn figure-btn-buy" target="_blank" rel="noopener noreferrer">
            🛒 ${currentLang === 'ru' ? 'Купить' : 'Buy'}
          </a>
        `;
      } else {
        saleBlockHtml = `
          <span class="figure-btn figure-btn-disabled">
            🛒 ${currentLang === 'ru' ? 'В продаже, ссылки нет' : 'For sale, no link'}
          </span>
        `;
      }
    }
    
    // ===== БЛОК ВКЛАДЫША =====
    let insertBlockHtml = '';
    if (figureType !== 'inserts' && figureType !== 'other') {
      const codeNorm = (figure.code || '').trim().toUpperCase();
      let pairedInserts = [];
      
      if (codeNorm && Array.isArray(series.inserts)) {
        pairedInserts = series.inserts.filter(ins => 
          (ins.code || '').trim().toUpperCase() === codeNorm
        );
      }
      
      if (pairedInserts.length > 0) {
        const insertTitle = pairedInserts.length === 1
          ? (currentLang === 'ru' ? 'Вкладыш' : 'Insert')
          : (currentLang === 'ru' ? 'Вкладыши' : 'Inserts');

        const insertsHtml = pairedInserts.map((pairedInsert, pi) => {
          const insertName = currentLang === 'en' && pairedInsert.name_en 
            ? pairedInsert.name_en 
            : (pairedInsert.name || '');
          const insertCode = pairedInsert.code || '';
          const insertImgUrl = pairedInsert.image 
            ? `${BASE_URL}/${pairedInsert.image}` 
            : 'images/placeholder.svg';
          
          const insertIdxInGallery = allSeriesImages.findIndex(img => img === insertImgUrl);
          const insertGalleryIdx = insertIdxInGallery !== -1 ? insertIdxInGallery : 0;
          
          return `
            <div class="single-insert-block">
              <div class="single-insert-content">
                <div class="single-insert-image-wrap">
                  <img src="${insertImgUrl}" 
                       alt="${escapeHtml(insertName)}" 
                       class="single-insert-image" 
                       onclick="openLightbox(${insertGalleryIdx}, window.seriesGalleryImages, window.seriesGalleryTitles)"
                       onerror="this.src='images/placeholder.svg'">
                </div>
              </div>
            </div>
          `;
        }).join('');

        insertBlockHtml = `
          <div class="multi-inserts-wrapper">
            <h3 class="single-insert-title" style="text-align:center;">📄 ${insertTitle}</h3>
            ${insertsHtml}
          </div>
        `;
      } else {
        insertBlockHtml = `
          <div class="single-insert-block single-insert-empty">
            <span class="single-insert-empty-icon">📄</span>
            <span class="single-insert-empty-text">${currentLang === 'ru' ? 'Вкладыш не добавлен' : 'Insert not added'}</span>
          </div>
        `;
      }
    }
    
    // ===== МЕТА-ДАННЫЕ =====
    let metaHtml = `
      <div class="figure-meta">
        <div class="figure-meta-item">
          <span class="meta-icon">📦</span>
          <a href="series.html?id=${escapeHtml(series.id)}" class="meta-link">${escapeHtml(seriesName)} (${escapeHtml(figureYear)})</a>
        </div>
        <div class="figure-meta-item">
          <span class="meta-icon">🏭</span>
          <a href="forsale.html?manufacturer=${escapeHtml(series.manufacturer)}" class="meta-link">${escapeHtml(manufacturerName)}</a>
        </div>
        <div class="figure-meta-item">
          <span class="meta-icon">📅</span>
          <span>${escapeHtml(figureYear)}</span>
        </div>
    `;

    if (figure.code || figure.code2) {
      metaHtml += `
        <div class="figure-meta-item" style="flex-wrap:wrap; gap:8px;">
          <span class="meta-icon">📇</span>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${figure.code ? `<span class="figure-code-value copyable-code" data-code="${escapeHtml(figure.code)}" title="Нажмите, чтобы скопировать">${escapeHtml(figure.code)}</span>` : ''}
            ${figure.code2 ? `<span class="figure-code-value copyable-code" data-code="${escapeHtml(figure.code2)}" title="Нажмите, чтобы скопировать" style="background:var(--clay-blue-bg); color:var(--clay-blue-dark); border-color:#b8d9f7;">${escapeHtml(figure.code2)}</span>` : ''}
          </div>
        </div>
      `;
    }

    // Выводим цены только если они есть (без надписей "Код 1:" и "Код 2:")
    let pricesHtml = '';
    if (figure.forsale && figure.price) {
      pricesHtml += `<span style="background:var(--clay-yellow-bg); color:var(--clay-yellow-dark); padding:4px 12px; border-radius:12px; font-weight:800; font-size:14px; display:inline-block;">${escapeHtml(figure.price)}</span>`;
    }
    if (figure.forsale2 && figure.price2) {
      pricesHtml += `<span style="background:var(--clay-yellow-bg); color:var(--clay-yellow-dark); padding:4px 12px; border-radius:12px; font-weight:800; font-size:14px; display:inline-block;">${escapeHtml(figure.price2)}</span>`;
    }

    if (pricesHtml) {
      metaHtml += `
        <div class="figure-meta-item" style="flex-wrap:wrap; gap:8px;">
          <span class="meta-icon">💰</span>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">${pricesHtml}</div>
        </div>
      `;
    }

    metaHtml += `</div>`;

    // ===== РЕНДЕР =====
    container.innerHTML = `
      <div class="figure-container">
        <h1 class="figure-title">${escapeHtml(name)}</h1>
        <div class="figure-content">
          
          <!-- Левая колонка: Фото и Кнопка -->
          <div class="figure-left-col">
            <div class="figure-image-wrapper">
              <img src="${imageUrl}" 
                   alt="${escapeHtml(name)}" 
                   class="figure-image" 
                   onclick="openLightbox(${imageIndex}, window.seriesGalleryImages || [], window.seriesGalleryTitles || [])" 
                   onerror="this.src='images/placeholder.svg'">
              <div class="figure-type-badge">
                ${escapeHtml(typeIcon)} ${escapeHtml(typeName)}${figureNumber ? ' #' + figureNumber : ''}
              </div>
            </div>
            ${saleBlockHtml ? `<div class="figure-sale-block">${saleBlockHtml}</div>` : ''}
          </div>
          
          <!-- Правая колонка: Вкладыш -->
          <div class="figure-insert-right">
            ${insertBlockHtml}
          </div>
          
          <!-- Нижний блок: Мета-данные -->
          <div class="figure-bottom">
            ${metaHtml}
          </div>
          
        </div>
      </div>
    `;
    
    applyTranslations();
  } catch(error) {
    console.error('Ошибка загрузки фигурки:', error);
    showError('Не удалось загрузить фигурку');
    container.innerHTML = '<p class="error-message">❌ Ошибка загрузки фигурки</p>';
  }
}

// ===== COLLAGE FUNCTIONS =====
let isDownloadingChecklist = false;

function showLoadingToast(message) {
  let toast = document.getElementById('loadingToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'loadingToast';
    toast.style.cssText = `
      position:fixed; bottom:20px; left:50%; transform:translateX(-50%);
      background:#4f46e5; color:white; padding:12px 24px; border-radius:30px;
      z-index:1001; font-size:14px; box-shadow:0 4px 12px rgba(0,0,0,0.2);
    `;
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = 'block';
}

function hideLoadingToast() {
  const toast = document.getElementById('loadingToast');
  if (toast) toast.style.display = 'none';
}

async function generateCollage(seriesId, seriesName, figures, extras, variants, lang, seriesYear = '') {
  return new Promise(async (resolve, reject) => {
    try {
      // ===== ОБЪЕДИНЯЕМ ВСЁ В ОДИН СПИСОК =====
      const allItems = [
        ...figures.map(f => ({ ...f, _type: 'figure', _typeLabel: lang === 'en' ? 'FIGURE' : 'ФИГУРКА' })),
        ...extras.map(f => ({ ...f, _type: 'extra', _typeLabel: lang === 'en' ? 'EXTRA' : 'ДОП' })),
        ...variants.map(f => ({ ...f, _type: 'variant', _typeLabel: lang === 'en' ? 'VARIANT' : 'ВАРИАНТ' }))
      ];

      if (allItems.length === 0) {
        return reject(new Error(lang === 'ru' ? 'Нет элементов для чек-листа' : 'No items for checklist'));
      }

      // ===== КАРТИНКИ =====
      const imageMap = new Map();
      for (const item of allItems) {
        const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
        const img = await loadImage(imageUrl);
        // Ключом делаем id + вариант (code1/code2), чтобы не было путаницы с одинаковыми id
        const key = item.id + '_' + (item._variant || 'default');
        imageMap.set(key, img || createEmptyImage());
      }

      const qrImage = await loadImage(`${BASE_URL}/images/qrcodesite.png`);

      function isDefaultName(item) {
        const checkName = (lang === 'en') ? (item.name_en || item.name || '') : (item.name || '');
        if (!checkName || !checkName.trim()) return true;
        const patterns = [
          /^Фигурка\s+\d+$/i, /^Figure\s+\d+$/i,
          /^Доп\s+\d+$/i, /^Extra\s+\d+$/i,
          /^Вариант\s+\d+$/i, /^Variant\s+\d+$/i,
          /^Вкладыш\s+\d+$/i, /^Insert\s+\d+$/i,
          /^Прочее\s+\d+$/i, /^Other\s+\d+$/i
        ];
        return patterns.some(p => p.test(checkName.trim()));
      }

      // ===== РАЗМЕРЫ =====
      const itemsPerRow = 6;
      const itemSize = 200;
      const itemGap = 16;
      const padding = 36;
      const headerHeight = 240;
      const footerHeight = 70;
      const qrSize = 180;
      const labelGap = 8;
      const codeRowHeight = 42;
      const nameRowHeight = 46;
      const stripeHeight = 30;

      const TITLE_FONT_SIZE = 40;
      const TITLE_LINE_HEIGHT = 50;

      // ===== ПАЛИТРА =====
      const PALETTE = {
        primary: '#4f46e5',
        primaryLight: '#818cf8',
        primaryDark: '#4338ca',
        darkMain: '#3730a3',
        darkLight: '#4338ca',
        text: '#1e1b4b',
        textMuted: '#64748b',
        white: '#ffffff',
        cardBorder: '#c7d2fe',
        nameBg: '#eff6ff',
        nameBorder: '#93c5fd',
        nameText: '#1e40af'
      };

      // ===== ЦВЕТА ПО ТИПУ =====
      const typeColors = {
        figure: {
          main: '#4f46e5',
          light: '#eef2ff',
          border: '#a5b4fc',
          label: lang === 'en' ? 'FIGURE' : 'ФИГУРКА'
        },
        extra: {
          main: '#047857',
          light: '#d1fae5',
          border: '#34d399',
          label: lang === 'en' ? 'EXTRA' : 'ДОП'
        },
        variant: {
          main: '#d97706',
          light: '#fef3c7',
          border: '#fbbf24',
          label: lang === 'en' ? 'VARIANT' : 'ВАРИАНТ'
        }
      };

      const totalWidth = padding * 2 + itemsPerRow * itemSize + (itemsPerRow - 1) * itemGap;
      const totalRows = Math.ceil(allItems.length / itemsPerRow);

      const cellHeight = stripeHeight + itemSize + labelGap + codeRowHeight + labelGap + nameRowHeight;

      let totalHeight = padding + headerHeight;
      totalHeight += 70;
      totalHeight += totalRows * cellHeight + Math.max(0, totalRows - 1) * itemGap;
      totalHeight += footerHeight + padding;

      // ===== CANVAS =====
      const SCALE = 1.5;
      const canvas = document.createElement('canvas');
      canvas.width = totalWidth * SCALE;
      canvas.height = totalHeight * SCALE;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.scale(SCALE, SCALE);

      // ===== ФОН =====
      const bgGrad = ctx.createLinearGradient(0, 0, totalWidth, totalHeight);
      bgGrad.addColorStop(0, '#fefce8');
      bgGrad.addColorStop(0.5, '#f5f3ff');
      bgGrad.addColorStop(1, '#ecfeff');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      const blob1 = ctx.createRadialGradient(totalWidth - 150, 150, 0, totalWidth - 150, 150, 400);
      blob1.addColorStop(0, 'rgba(129, 140, 248, 0.15)');
      blob1.addColorStop(1, 'rgba(129, 140, 248, 0)');
      ctx.fillStyle = blob1;
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      const blob2 = ctx.createRadialGradient(150, totalHeight - 150, 0, 150, totalHeight - 150, 400);
      blob2.addColorStop(0, 'rgba(34, 211, 238, 0.10)');
      blob2.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = blob2;
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // ===== ЛОГОТИП =====
      const logoImage = await loadImage(`${BASE_URL}/images/logo.webp`);
      const logoSize = 150;
      const logoX = (totalWidth - logoSize) / 2 + 60;
      const logoY = padding + 5;

      if (logoImage && logoImage.complete && logoImage.naturalWidth > 0) {
        const iw = logoImage.naturalWidth;
        const ih = logoImage.naturalHeight;
        let dw, dh;
        if (iw > ih) { dw = logoSize; dh = (ih / iw) * logoSize; }
        else { dh = logoSize; dw = (iw / ih) * logoSize; }
        ctx.drawImage(logoImage, logoX + (logoSize - dw) / 2, logoY + (logoSize - dh) / 2, dw, dh);
      }

      // ===== НАЗВАНИЕ СЕРИИ =====
      const titleY = padding + 20;
      ctx.fillStyle = PALETTE.primary;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(padding, titleY, 6, 50, 3);
      else ctx.rect(padding, titleY, 6, 50);
      ctx.fill();

      ctx.font = `bold ${TITLE_FONT_SIZE}px Inter, system-ui`;
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      const titleBoxX = padding + 22;
      const logoLeftEdge = logoX - 20;
      const titleBoxWidth = logoLeftEdge - titleBoxX;

      const titleWords = String(seriesName || 'Checklist').split(' ');
      const titleLines = [];
      let currentTitleLine = '';
      for (const word of titleWords) {
        const testLine = currentTitleLine ? currentTitleLine + ' ' + word : word;
        if (ctx.measureText(testLine).width > titleBoxWidth && currentTitleLine) {
          titleLines.push(currentTitleLine);
          currentTitleLine = word;
        } else currentTitleLine = testLine;
      }
      if (currentTitleLine) titleLines.push(currentTitleLine);

      const displayTitleLines = titleLines.slice(0, 3);
      let titleRowY = titleY - 3;
      displayTitleLines.forEach((line, idx) => ctx.fillText(line, titleBoxX, titleRowY + idx * TITLE_LINE_HEIGHT));

      const titleBlockHeight = displayTitleLines.length * TITLE_LINE_HEIGHT;
      const yearY = titleRowY + titleBlockHeight + 10;

      // ===== ГОД =====
      if (seriesYear) {
        ctx.font = `bold 28px Inter, system-ui`;
        ctx.fillStyle = PALETTE.primary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(seriesYear), titleBoxX, yearY);
      }

      // ===== QR-КОД =====
      const qrX = totalWidth - padding - qrSize;
      const qrY = padding + 10;

      ctx.save();
      ctx.shadowColor = 'rgba(79, 70, 229, 0.15)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 20);
      else ctx.rect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = PALETTE.cardBorder;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 20);
      else ctx.rect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
      ctx.stroke();

      if (qrImage && qrImage.complete && qrImage.naturalWidth > 0) {
        ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
      } else {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(qrX, qrY, qrSize, qrSize);
        ctx.fillStyle = PALETTE.primary;
        ctx.font = 'bold 60px Inter, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QR', qrX + qrSize/2, qrY + qrSize/2);
      }

      // ===== ЗАГОЛОВОК "ПОЛНАЯ КОЛЛЕКЦИЯ (ВСЕГО N)" =====
      const sectionHeaderY = padding + headerHeight - 20;
      const sectionText = lang === 'ru'
        ? `ПОЛНАЯ КОЛЛЕКЦИЯ (ВСЕГО ${allItems.length})`
        : `FULL COLLECTION (TOTAL ${allItems.length})`;

      ctx.font = 'bold 22px Inter, system-ui';
      const sectionTextW = ctx.measureText(sectionText).width;
      const sectionHeaderW = sectionTextW + 70;
      const sectionHeaderH = 46;

      const sectionGrad = ctx.createLinearGradient(padding, sectionHeaderY, padding + sectionHeaderW, sectionHeaderY + sectionHeaderH);
      sectionGrad.addColorStop(0, PALETTE.darkMain);
      sectionGrad.addColorStop(1, PALETTE.darkLight);

      ctx.save();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(padding, sectionHeaderY + 4, sectionHeaderW, sectionHeaderH, 23);
      else ctx.rect(padding, sectionHeaderY + 4, sectionHeaderW, sectionHeaderH);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = sectionGrad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(padding, sectionHeaderY, sectionHeaderW, sectionHeaderH, 23);
      else ctx.rect(padding, sectionHeaderY, sectionHeaderW, sectionHeaderH);
      ctx.fill();

      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sectionText, padding + sectionHeaderW / 2, sectionHeaderY + sectionHeaderH / 2 + 1);

      // ============================================================
      // ФУНКЦИЯ ОТРИСОВКИ ОДНОЙ КАРТОЧКИ
      // ============================================================
      function drawCell(x, y, item, num) {
        const tc = typeColors[item._type] || typeColors.figure;

        // ===== ВЕРХНЯЯ ПОЛОСКА =====
        const stripeY = y;
        const stripeH = stripeHeight;

        ctx.save();
        ctx.fillStyle = tc.main;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, stripeY + 2, itemSize, stripeH, [12, 12, 0, 0]);
        else ctx.rect(x, stripeY, itemSize, stripeH);
        ctx.fill();
        ctx.restore();

        const stripeGrad = ctx.createLinearGradient(x, stripeY, x + itemSize, stripeY + stripeH);
        stripeGrad.addColorStop(0, tc.main);
        stripeGrad.addColorStop(1, tc.border);

        ctx.fillStyle = stripeGrad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, stripeY, itemSize, stripeH, [12, 12, 0, 0]);
        else ctx.rect(x, stripeY, itemSize, stripeH);
        ctx.fill();

        ctx.font = 'bold 12px Inter, system-ui';
        ctx.fillStyle = PALETTE.white;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tc.label, x + itemSize / 2, stripeY + stripeH / 2 + 1);

        // ===== КАРТОЧКА ФОТО =====
        const photoY = stripeY + stripeH;
        const photoH = itemSize;

        ctx.save();
        ctx.shadowColor = 'rgba(79, 70, 229, 0.12)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetY = 5;
        ctx.fillStyle = PALETTE.white;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, photoY, itemSize, photoH, [0, 0, 12, 12]);
        else ctx.rect(x, photoY, itemSize, photoH);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = tc.border;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, photoY, itemSize, photoH, [0, 0, 12, 12]);
        else ctx.rect(x, photoY, itemSize, photoH);
        ctx.stroke();

        // ===== ФОТО =====
        const innerPad = 4;
        const innerW = itemSize - innerPad * 2;
        const innerH = photoH - innerPad * 2;

        const photoBgGrad = ctx.createLinearGradient(x, photoY, x + itemSize, photoY + photoH);
        photoBgGrad.addColorStop(0, '#f8fafc');
        photoBgGrad.addColorStop(0.5, '#f1f5f9');
        photoBgGrad.addColorStop(1, '#e0e7ff');

        ctx.fillStyle = photoBgGrad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x + innerPad, photoY + innerPad, innerW, innerH, 8);
        else ctx.rect(x + innerPad, photoY + innerPad, innerW, innerH);
        ctx.fill();

        // Достаём картинку по ключу (id + вариант)
        const key = item.id + '_' + (item._variant || 'default');
        const img = imageMap.get(key);
        if (img && img.complete && img.naturalWidth > 0) {
          const maxImgW = innerW - 8;
          const maxImgH = innerH - 8;
          const iw = img.naturalWidth;
          const ih = img.naturalHeight;
          const ratio = Math.min(maxImgW / iw, maxImgH / ih);
          const dw = iw * ratio;
          const dh = ih * ratio;
          const imgX = x + (itemSize - dw) / 2;
          const imgY = photoY + (photoH - dh) / 2;

          ctx.save();
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x + innerPad, photoY + innerPad, innerW, innerH, 8);
          else ctx.rect(x + innerPad, photoY + innerPad, innerW, innerH);
          ctx.clip();
          ctx.drawImage(img, imgX, imgY, dw, dh);
          ctx.restore();
        } else {
          ctx.font = '40px Inter';
          ctx.fillStyle = '#94a3b8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🖼️', x + itemSize/2, photoY + photoH/2);
        }

        // ===== ВОДЯНОЙ ЗНАК =====
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.translate(x + itemSize/2, photoY + photoH/2);
        ctx.rotate(-Math.PI / 4);
        ctx.font = `bold ${Math.floor(itemSize * 0.14)}px Inter, system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = PALETTE.white;
        ctx.strokeText('MANSUR', 0, 0);
        ctx.fillStyle = tc.main;
        ctx.fillText('MANSUR', 0, 0);
        ctx.restore();

        // ===== НОМЕР =====
        const labelY = photoY + photoH + labelGap;
        const numCircleR = 19;
        const numCX = x + numCircleR;

        const numGrad = ctx.createLinearGradient(numCX - numCircleR, labelY + numCircleR, numCX + numCircleR, labelY + numCircleR * 3);
        numGrad.addColorStop(0, PALETTE.primary);
        numGrad.addColorStop(1, PALETTE.primaryLight);

        ctx.save();
        ctx.fillStyle = PALETTE.primaryDark;
        ctx.beginPath();
        ctx.arc(numCX, labelY + numCircleR + 3, numCircleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = numGrad;
        ctx.beginPath();
        ctx.arc(numCX, labelY + numCircleR, numCircleR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PALETTE.white;
        ctx.font = 'bold 20px Inter, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), numCX, labelY + numCircleR + 1);

        // ===== КОД =====
        const itemCode = item.code && item.code.trim() ? item.code : '';
        const codeX = x + numCircleR * 2 + 8;
        const codeW = itemSize - (numCircleR * 2) - 8;
        const codeH = codeRowHeight;

        ctx.save();
        ctx.fillStyle = PALETTE.cardBorder;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(codeX, labelY + 2, codeW, codeH, 10);
        else ctx.rect(codeX, labelY + 2, codeW, codeH);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#eef2ff';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(codeX, labelY, codeW, codeH, 10);
        else ctx.rect(codeX, labelY, codeW, codeH);
        ctx.fill();

        ctx.strokeStyle = PALETTE.primary;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(codeX, labelY, codeW, codeH, 10);
        else ctx.rect(codeX, labelY, codeW, codeH);
        ctx.stroke();

        if (itemCode) {
          let displayCode = itemCode;
          ctx.font = 'bold 17px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          while (ctx.measureText(displayCode).width > codeW - 16 && displayCode.length > 3) {
            displayCode = displayCode.substring(0, displayCode.length - 1);
          }
          if (displayCode !== itemCode) {
            displayCode = displayCode.substring(0, displayCode.length - 1) + '…';
          }

          const textCX = codeX + codeW/2;
          const textCY = labelY + codeH/2 + 1;

          ctx.lineWidth = 4;
          ctx.strokeStyle = PALETTE.white;
          ctx.strokeText(displayCode, textCX, textCY);

          ctx.fillStyle = PALETTE.primary;
          ctx.fillText(displayCode, textCX, textCY);
        } else {
          const lineY = labelY + codeH / 2;
          const lineX1 = codeX + 20;
          const lineX2 = codeX + codeW - 20;

          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.strokeStyle = PALETTE.white;
          ctx.beginPath();
          ctx.moveTo(lineX1, lineY);
          ctx.lineTo(lineX2, lineY);
          ctx.stroke();

          ctx.lineWidth = 3;
          ctx.strokeStyle = PALETTE.primary;
          ctx.beginPath();
          ctx.moveTo(lineX1, lineY);
          ctx.lineTo(lineX2, lineY);
          ctx.stroke();
        }

        // ===== НАЗВАНИЕ =====
        const nameY = labelY + codeRowHeight + labelGap;
        const itemName = (lang === 'en' && item.name_en) ? item.name_en : item.name;
        const isDefault = isDefaultName(item);

        const nameX = x;
        const nameW = itemSize;
        const nameH = nameRowHeight;

        ctx.save();
        ctx.fillStyle = PALETTE.nameBorder;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(nameX, nameY + 2, nameW, nameH, 10);
        else ctx.rect(nameX, nameY + 2, nameW, nameH);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = PALETTE.nameBg;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(nameX, nameY, nameW, nameH, 10);
        else ctx.rect(nameX, nameY, nameW, nameH);
        ctx.fill();

        ctx.strokeStyle = PALETTE.nameBorder;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(nameX, nameY, nameW, nameH, 10);
        else ctx.rect(nameX, nameY, nameW, nameH);
        ctx.stroke();

        if (!isDefault && itemName) {
          ctx.font = 'bold 15px Inter, system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const maxW = nameW - 16;
          const words = itemName.split(' ');
          const lines = [];
          let cur = '';
          for (const w of words) {
            const test = cur ? cur + ' ' + w : w;
            if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
            else cur = test;
          }
          if (cur) lines.push(cur);

          const dispLines = lines.slice(0, 2);
          const lh = 17;
          const totalTextH = dispLines.length * lh;
          const startY = nameY + (nameH - totalTextH) / 2 + lh / 2;

          dispLines.forEach((line, k) => {
            const ly = startY + k * lh;

            ctx.lineWidth = 3;
            ctx.strokeStyle = PALETTE.white;
            ctx.strokeText(line, nameX + nameW / 2, ly);

            ctx.fillStyle = PALETTE.nameText;
            ctx.fillText(line, nameX + nameW / 2, ly);
          });
        } else {
          const lineY = nameY + nameH / 2;
          const lineX1 = nameX + 20;
          const lineX2 = nameX + nameW - 20;

          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.strokeStyle = PALETTE.white;
          ctx.beginPath();
          ctx.moveTo(lineX1, lineY);
          ctx.lineTo(lineX2, lineY);
          ctx.stroke();

          ctx.lineWidth = 3;
          ctx.strokeStyle = PALETTE.nameText;
          ctx.beginPath();
          ctx.moveTo(lineX1, lineY);
          ctx.lineTo(lineX2, lineY);
          ctx.stroke();
        }
      }

      // ===== РИСУЕМ КАРТОЧКИ =====
      let gridY = sectionHeaderY + sectionHeaderH + 20;
      let col = 0;

      for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i];
        const x = padding + col * (itemSize + itemGap);
        drawCell(x, gridY, item, i + 1);

        col++;
        if (col >= itemsPerRow) {
          col = 0;
          gridY += cellHeight + itemGap;
        }
      }

      // ===== ФУТЕР =====
      const footerY = totalHeight - footerHeight;

      ctx.strokeStyle = PALETTE.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padding, footerY);
      ctx.lineTo(totalWidth - padding, footerY);
      ctx.stroke();

      ctx.font = 'bold 18px Inter, system-ui';
      ctx.fillStyle = PALETTE.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        lang === 'ru' ? 'Скачано с manspo.github.io' : 'Downloaded from manspo.github.io',
        padding, footerY + footerHeight / 2
      );

      // ===== ЭКСПОРТ =====
      const jpegData = canvas.toDataURL('image/jpeg', 0.95);
      resolve(jpegData);
    } catch (error) {
      console.error('Ошибка создания коллажа:', error);
      reject(error);
    }
  });
}

async function downloadCollage(seriesId, seriesName, onlyForSale = false) {
    if (isDownloadingChecklist) {
        console.warn('⏳ Уже генерируется чек-лист');
        return;
    }
    
    isDownloadingChecklist = true;
    
    try {
        const lang = localStorage.getItem("lang") || "ru";
        showLoadingToast(lang === 'ru' ? 'Генерация чек-листа...' : 'Generating checklist...');
        
        const series = await loadSeriesById(seriesId);
        if (!series) {
            showError(lang === 'ru' ? 'Ошибка загрузки серии' : 'Error loading series');
            hideLoadingToast();
            isDownloadingChecklist = false;
            return;
        }
        
        // Берём только элементы, которые в продаже (если onlyForSale)
        let figures = series.figures || [];
        let extras = series.extras || [];
        let variants = series.variants || [];
        
        if (onlyForSale) {
            // Функция для разворачивания фигурки в две карточки, если оба кода в продаже
            const expandForsaleItems = (arr) => {
                const result = [];
                (arr || []).forEach(item => {
                    if (item.forsale === true) {
                        result.push({ ...item, _variant: 'code1', code: item.code });
                    }
                    if (item.forsale2 === true && item.code2) {
                        result.push({ ...item, _variant: 'code2', code: item.code2 });
                    }
                });
                return result;
            };

            figures = expandForsaleItems(figures);
            extras = expandForsaleItems(extras);
            variants = expandForsaleItems(variants);
        }
        
        if (figures.length === 0 && extras.length === 0 && variants.length === 0) {
            showError(
                onlyForSale
                    ? (lang === 'ru' ? 'Нет фигурок в продаже' : 'No figures for sale')
                    : (lang === 'ru' ? 'Нет элементов для чек-листа' : 'No items for checklist')
            );
            hideLoadingToast();
            isDownloadingChecklist = false;
            return;
        }
        
        // Название чек-листа — добавляем пометку для версии "на продажу"
        let seriesTitle = lang === 'en' && series.name_en ? series.name_en : series.name;
        const seriesYear = series.year || '';
        
        if (onlyForSale) {
            seriesTitle += lang === 'ru' ? ' (на продажу)' : ' (for sale)';
        }

        const jpegData = await generateCollage(seriesId, seriesTitle, figures, extras, variants, lang, seriesYear);
        const safeName = seriesTitle.replace(/[^a-zа-яё0-9]/gi, '_');
        const fileName = `checklist_${safeName}_${Date.now()}.jpg`;
        
        if (window.Capacitor && window.Capacitor.isNativePlatform()) {
            if (window.FileHelper) {
                try {
                    const base64Data = jpegData.split(',')[1];
                    const savedPath = await saveChecklistNative(base64Data, fileName);
                    if (savedPath) {
                        alert(`✅ Чек-лист сохранен!\n\n📁 ${savedPath}`);
                        hideLoadingToast();
                        showSuccess('✅ Чек-лист сохранен');
                        isDownloadingChecklist = false;
                        return;
                    }
                } catch (nativeError) {}
            }
            
            try {
                const Filesystem = window.Capacitor.Plugins.Filesystem;
                if (Filesystem) {
                    const base64Data = jpegData.split(',')[1];
                    const dirs = [
                        { dir: 3, name: 'Documents' },
                        { dir: 2, name: 'Cache' },
                        { dir: 1, name: 'Data' }
                    ];
                    for (const d of dirs) {
                        try {
                            const result = await Filesystem.writeFile({
                                path: fileName,
                                data: base64Data,
                                directory: d.dir,
                                recursive: true
                            });
                            alert(`✅ Сохранено в ${d.name}`);
                            hideLoadingToast();
                            showSuccess(`✅ Чек-лист сохранен`);
                            isDownloadingChecklist = false;
                            return;
                        } catch (dirError) {}
                    }
                }
            } catch (fsError) {}
            
            throw new Error('Не удалось сохранить чек-лист.');
        }
        
        const link = document.createElement("a");
        link.href = jpegData;
        link.download = `checklist_${safeName}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        hideLoadingToast();
        showSuccess('✅ Чек-лист скачан');
        
    } catch (error) {
        console.error('❌ Ошибка сохранения чек-листа:', error);
        hideLoadingToast();
        const lang = localStorage.getItem("lang") || "ru";
        showError(lang === 'ru' ? 'Не удалось сохранить чек-лист: ' + error.message : 'Failed to save checklist: ' + error.message);
    } finally {
        isDownloadingChecklist = false;
    }
}

// ===== СТРАНИЦА ОДИНАКОВЫХ ФИГУРОК =====
async function initSameFigures() {
  const container = document.getElementById('sameFiguresContainer');
  const pageTitle = document.getElementById('pageTitle');
  const pageSubtitle = document.getElementById('pageSubtitle');
  if (!container) return;

  const urlParams = new URLSearchParams(location.search);
  const code = urlParams.get('code');

  const currentLang = localStorage.getItem("lang") || "ru";

  if (!code) {
    container.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Код фигурки не указан' : 'Figure code not specified'}</p>`;
    return;
  }

  // Скелетон уже в HTML — просто оставляем его до загрузки
  try {
    // Загружаем search.json
    const res = await fetch(`${BASE_URL}/data/search.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    let searchIndex = await res.json();

    // Ищем все фигурки с таким же кодом (без учёта регистра, обрезаем пробелы)
    const codeNorm = code.trim().toLowerCase();
    let matches = searchIndex.filter(item => 
      item.code && item.code.trim().toLowerCase() === codeNorm
    );


    // Обновляем заголовок (код всегда ВЕРХНИМ регистром)
    const codeDisplay = code.trim().toUpperCase();
    if (pageTitle) {
      pageTitle.textContent = currentLang === 'ru' 
        ? `🔍 Фигурки с кодом «${codeDisplay}»` 
        : `🔍 Figures with code «${codeDisplay}»`;
    }
    if (pageSubtitle) {
      pageSubtitle.textContent = currentLang === 'ru'
        ? `Найдено: ${matches.length}`
        : `Found: ${matches.length}`;
    }

    if (matches.length === 0) {
      container.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Фигурки с таким кодом не найдены' : 'No figures found with this code'}</p>`;
      return;
    }

    // Группируем по сериям
    const bySeries = new Map();
    matches.forEach(item => {
      if (!bySeries.has(item.seriesId)) {
        bySeries.set(item.seriesId, {
          seriesId: item.seriesId,
          seriesName: item.seriesName,
          seriesName_en: item.seriesName_en,
          seriesYear: item.seriesYear,
          manufacturer: item.manufacturer,
          items: []
        });
      }
      bySeries.get(item.seriesId).items.push(item);
    });

    const manufacturers = await loadManufacturers();

    let html = '';
    bySeries.forEach(group => {
      const seriesName = currentLang === 'en' && group.seriesName_en 
        ? group.seriesName_en 
        : group.seriesName;
      const manufacturerName = manufacturers[group.manufacturer]?.[currentLang] || group.manufacturer;

      html += `
        <div class="same-figures-group">
          <div class="same-figures-series-header">
            <a href="series.html?id=${escapeHtml(group.seriesId)}" class="same-figures-series-link">
              <span class="same-figures-series-name">${escapeHtml(seriesName)}</span>
              <span class="same-figures-series-meta">${escapeHtml(group.seriesYear)} · ${escapeHtml(manufacturerName)}</span>
            </a>
          </div>
          <div class="same-figures-list">
            ${group.items.map(item => {
              const itemName = currentLang === 'en' && item.name_en 
                ? item.name_en 
                : item.name;
              const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
              return `
                <a href="figure.html?series=${escapeHtml(item.seriesId)}&fig=${escapeHtml(item.id)}" class="same-figure-card">
                  <img src="${imageUrl}" alt="${escapeHtml(itemName)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
                  <div class="same-figure-info">
                    <div class="same-figure-name">${escapeHtml(itemName)}</div>
                    <div class="same-figure-code">${escapeHtml(item.code || '')}</div>
                  </div>
                </a>
              `;
            }).join('')}
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
    applyTranslations();
    
    // ===== Освобождаем память =====
    searchIndex = null;
    if (typeof matches !== 'undefined') matches.length = 0;
  } catch (error) {
    console.error('Ошибка загрузки одинаковых фигурок:', error);
    container.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}

// ===== СТРАНИЦА ВСЕХ ДУБЛЕЙ =====
async function initAllDuplicates() {
  const container = document.getElementById('allDuplicatesContainer');
  const pageSubtitle = document.getElementById('pageSubtitle');
  const searchInput = document.getElementById('dupSearchInput');
  if (!container) return;

  const currentLang = localStorage.getItem("lang") || "ru";
  let allCodes = [];
  let currentQuery = '';

  try {
    // 1. Грузим code-counts.json — там только коды с числом вхождений
    const countsRes = await fetch(`${BASE_URL}/data/code-counts.json`);
    if (!countsRes.ok) throw new Error(`HTTP ${countsRes.status}`);
    const counts = await countsRes.json();

    // 2. Отбираем только дубли (>= 2)
    allCodes = Object.keys(counts)
      .filter(code => counts[code] >= 2)
      .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));

    if (allCodes.length === 0) {
      container.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Дублей не найдено' : 'No duplicates found'}</p>`;
      return;
    }

    // 3. Грузим search.json, чтобы найти картинку-превью для каждого кода
    const codeToImage = {};
    try {
      const searchRes = await fetch(`${BASE_URL}/data/search.json`);
      if (searchRes.ok) {
        const searchIndex = await searchRes.json();
        searchIndex.forEach(item => {
          const c = (item.code || '').trim().toLowerCase();
          if (!c || !item.image) return;
          // Сохраняем первую картинку для кода
          if (!codeToImage[c]) {
            codeToImage[c] = item.image;
          }
        });
      }
    } catch (e) {
      console.warn('Не удалось загрузить search.json для превью дублей:', e);
    }

    function render() {
      const filtered = currentQuery
        ? allCodes.filter(c => c.includes(currentQuery))
        : allCodes;

      if (pageSubtitle) {
        pageSubtitle.textContent = currentLang === 'ru'
          ? `Найдено кодов: ${filtered.length}`
          : `Codes found: ${filtered.length}`;
      }

      if (filtered.length === 0) {
        container.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Ничего не найдено' : 'Nothing found'}</p>`;
        return;
      }

      container.innerHTML = `
        <div class="duplicates-grid">
          ${filtered.map(code => {
            const imgPath = codeToImage[code.toLowerCase()];
            const imgUrl = imgPath ? `${BASE_URL}/${imgPath}` : 'images/placeholder.svg';
            return `
              <a href="same-figures.html?code=${encodeURIComponent(code)}" class="duplicate-card">
                <div class="duplicate-image-wrapper">
                  <img src="${imgUrl}" alt="${escapeHtml(code.toUpperCase())}" loading="lazy" onerror="this.src='images/placeholder.svg'">
                </div>
                <div class="duplicate-code">${escapeHtml(code.toUpperCase())}</div>
                <div class="duplicate-count">
                  <span class="duplicate-count-num">${counts[code]}</span>
                  <span class="duplicate-count-label">${currentLang === 'ru' ? 'совпадений' : 'matches'}</span>
                </div>
                <div class="duplicate-icon">🔗</div>
              </a>
            `;
          }).join('')}
        </div>
      `;
      applyTranslations();
    }

    if (searchInput) {
      searchInput.oninput = debounce((e) => {
        currentQuery = e.target.value.toLowerCase().trim();
        render();
      }, CONFIG.DEBOUNCE_DELAY);
    }

    render();
  } catch (error) {
    console.error('Ошибка загрузки дублей:', error);
    container.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}
 
// ===== СТРАНИЦА КАТАЛОГА ФИГУРОК =====
async function initFigures() {
  const grid = document.getElementById('figuresGrid');
  const subtitle = document.getElementById('figuresSubtitle');
  if (!grid) return;
  
  const currentLang = localStorage.getItem("lang") || "ru";
  const ITEMS_PER_PAGE = 24;   // ← сколько фигурок на странице
  
  try {
    await loadManufacturers();
    const manufacturers = await loadManufacturers();
    
const [searchIndex, singlesIndex] = await Promise.all([
  loadSearch(),
  fetch(`${BASE_URL}/data/singles/index.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))
]);
await loadData(); // ← отдельным вызовом
    
    // Фигурки из серий (figures, extras, variants — без inserts и other)
    const figuresFromSeries = searchIndex
      .filter(item => item.type === 'figures' || item.type === 'extras' || item.type === 'variants')
      .map(item => ({
        ...item,
        fromSeries: true,
        year: item.seriesYear,
        hasInsert: !!findInsertForFigure(searchIndex, item)
      }));
    
    // Одиночные фигурки
    let singlesFigures = [];
    const singleKeys = Object.keys(singlesIndex || {});
    for (const m of singleKeys) {
      try {
        const res = await fetch(`${BASE_URL}/data/singles/${m}.json`);
        if (!res.ok) continue;
        const arr = await res.json();
        if (!Array.isArray(arr)) continue;
        arr.forEach(item => {
          // Проверяем и новый массив inserts, и старый одиночный insert
          const itemInserts = Array.isArray(item.inserts) ? item.inserts : (item.insert ? [item.insert] : []);
          singlesFigures.push({
            ...item,
            fromSeries: false,
            seriesName: null,
            seriesName_en: null,
            year: item.year,
            hasInsert: itemInserts.length > 0,
            inserts: itemInserts
          });
        });
      } catch (e) {
        console.warn('Ошибка загрузки singles/', m, e);
      }
    }
    
    const allFigures = [...figuresFromSeries, ...singlesFigures];
    
    // Фильтры производителей
    const uniqueManufacturers = [...new Set(allFigures.map(f => f.manufacturer))];
    const sortedManufacturers = manufacturerOrder.filter(m => uniqueManufacturers.includes(m));
    
    let currentFilter = 'all';
    let currentSort = 'date-desc';
    let searchQuery = '';
    let currentPage = 1;
    
    const filterGroup = document.getElementById('figuresFilterGroup');
    if (filterGroup) {
      filterGroup.innerHTML = '';
      
      const allBtn = document.createElement('button');
      allBtn.className = 'filter-btn active';
      allBtn.dataset.filter = 'all';
      allBtn.textContent = currentLang === 'ru' ? 'Все' : 'All';
      filterGroup.appendChild(allBtn);
      
      sortedManufacturers.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.dataset.filter = m;
        btn.textContent = displayName;
        filterGroup.appendChild(btn);
      });
      
      filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
          filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentFilter = btn.dataset.filter;
          currentPage = 1;
          render();
        };
      });
    }
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.value = currentSort;
      sortSelect.onchange = () => {
        currentSort = sortSelect.value;
        currentPage = 1;
        render();
      };
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.oninput = debounce((e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        currentPage = 1;
        render();
      }, CONFIG.DEBOUNCE_DELAY);
    }
    
    // ===== ПАГИНАЦИЯ =====
    // ===== ПАГИНАЦИЯ =====
    // ВАЖНО: currentPage — НЕ параметр, а внешняя переменная initFigures.
    // Поэтому меняем её напрямую, иначе изменения теряются.
    function renderPagination(totalItems, itemsPerPage) {
      const totalPages = Math.ceil(totalItems / itemsPerPage);
      if (totalPages <= 1) return null;
      
      const container = document.createElement('div');
      container.className = 'pagination';
      
      const prevBtn = document.createElement('button');
      prevBtn.className = 'page-btn';
      prevBtn.textContent = '‹';
      prevBtn.disabled = currentPage <= 1;
      prevBtn.type = 'button';
      prevBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (currentPage > 1) {
          currentPage = currentPage - 1;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      container.appendChild(prevBtn);
      
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, startPage + 4);
      if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);
      
      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.dataset.page = i;
        btn.type = 'button';
        
        (function(pageNum) {
          btn.addEventListener('click', function(e) {
            e.preventDefault();
            currentPage = pageNum;
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        })(i);
        
        container.appendChild(btn);
      }
      
      const nextBtn = document.createElement('button');
      nextBtn.className = 'page-btn';
      nextBtn.textContent = '›';
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (currentPage < totalPages) {
          currentPage = currentPage + 1;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      container.appendChild(nextBtn);
      
      return container;
    }
    
    function render() {
      let list = [...allFigures];
      
      if (currentFilter !== 'all') {
        list = list.filter(f => f.manufacturer === currentFilter);
      }
      
      if (searchQuery) {
        const q = searchQuery;
        list = list.filter(f => 
          (f.code || '').toLowerCase().includes(q) ||
          (f.code2 || '').toLowerCase().includes(q) ||
          (f.name || '').toLowerCase().includes(q) ||
          (f.name_en || '').toLowerCase().includes(q)
        );
      }
      
      // Порядок серий по index.json
      const seriesOrder = {};
      (window.seriesIndex || []).forEach((s, i) => { seriesOrder[s.id] = i; });

      // Сортировка
      if (currentSort === 'date-desc') {
        list.sort((a, b) => {
          const da = a.date_added || '';
          const db = b.date_added || '';
          if (db !== da) return db.localeCompare(da);
          return (a.name || '').localeCompare(b.name || '');
        });
      } else if (currentSort === 'date-asc') {
        list.sort((a, b) => {
          const da = a.date_added || '';
          const db = b.date_added || '';
          if (da !== db) return da.localeCompare(db);
          return (a.name || '').localeCompare(b.name || '');
        });
      } else if (currentSort === 'name') {
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (currentSort === 'name-desc') {
        list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      } else if (currentSort === 'year') {
        list.sort((a, b) => (a.year || 0) - (b.year || 0));
      } else if (currentSort === 'year-desc') {
        list.sort((a, b) => (b.year || 0) - (a.year || 0));
      }
      
      if (subtitle) {
        subtitle.textContent = currentLang === 'ru'
          ? `Найдено фигурок: ${list.length}`
          : `Figures found: ${list.length}`;
      }
      
      grid.innerHTML = '';
      
      if (list.length === 0) {
        grid.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Ничего не найдено' : 'Nothing found'}</p>`;
        return;
      }
      
      // Пагинация
      const start = (currentPage - 1) * ITEMS_PER_PAGE;
      const end = start + ITEMS_PER_PAGE;
      const paginated = list.slice(start, end);
      
      paginated.forEach(item => {
        const card = document.createElement('a');
        
        if (item.fromSeries) {
          card.href = `figure.html?series=${encodeURIComponent(item.seriesId)}&fig=${encodeURIComponent(item.id)}`;
        } else {
          card.href = `single-figure.html?id=${encodeURIComponent(item.id)}&manufacturer=${encodeURIComponent(item.manufacturer)}`;
        }
        
        card.className = 'figure-catalog-card';
        
        let name = currentLang === 'en' && item.name_en ? item.name_en : item.name;
        
        // Если имя фигурки — просто цифра или дефолтное — дополняем названием серии
        const isNumericName = /^\d+$/.test((name || '').trim());
        const isDefaultName = /^(Фигурка|Figure|Доп|Extra|Вариант|Variant)\s+\d+$/i.test((name || '').trim());
        
        if (item.fromSeries && (isNumericName || isDefaultName)) {
          const seriesName = currentLang === 'en' && item.seriesName_en 
            ? item.seriesName_en 
            : item.seriesName;
          if (isNumericName) {
            name = `${name} · ${seriesName}`;
          } else {
            const numMatch = name.match(/\d+/);
            name = numMatch ? `${seriesName} · ${numMatch[0]}` : seriesName;
          }
        }
        
        const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
        const manufacturerName = manufacturers[item.manufacturer]?.[currentLang] || item.manufacturer;
        
const typeLabels = {
  'figures': { ru: 'Фигурка', en: 'Figure' },
  'extras':  { ru: 'Доп',     en: 'Extra' },
  'variants':{ ru: 'Вариант', en: 'Variant' }
};
const typeLabel = typeLabels[item.type]?.[currentLang] || '';

card.innerHTML = `
  <div class="figure-catalog-image">
    <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
    ${item.hasInsert ? `<div class="figure-catalog-insert-badge" title="${currentLang === 'ru' ? 'Есть вкладыш' : 'Has insert'}">📄</div>` : ''}
  </div>
  <div class="figure-catalog-body">
    <div class="figure-catalog-name">${escapeHtml(name)}</div>
    <div class="figure-catalog-codes">
      ${typeLabel ? `<span class="figure-catalog-type">${typeLabel}</span>` : ''}
      ${item.code ? `<span class="figure-catalog-code">${escapeHtml(item.code)}</span>` : ''}
      ${item.code2 ? `<span class="figure-catalog-code figure-catalog-code2">${escapeHtml(item.code2)}</span>` : ''}
    </div>
    <div class="figure-catalog-meta">
      ${item.fromSeries 
        ? `<a href="series.html?id=${encodeURIComponent(item.seriesId)}" class="figure-catalog-series-link">${escapeHtml(currentLang === 'en' && item.seriesName_en ? item.seriesName_en : item.seriesName)}</a>`
        : `<span class="figure-catalog-single">${currentLang === 'ru' ? 'Без серии' : 'No series'}</span>`
      }
    </div>
    <div class="figure-catalog-meta-second">
      ${escapeHtml(item.year || '')} · ${escapeHtml(manufacturerName)}
    </div>
  </div>
`;
        
        grid.appendChild(card);
      });
      
      // Пагинация внизу
      const pag = renderPagination(list.length, ITEMS_PER_PAGE);
      if (pag) grid.appendChild(pag);
      
      applyTranslations();
    }
    
    render();
  } catch (error) {
    console.error('Ошибка загрузки каталога фигурок:', error);
    grid.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}

// ===== СТРАНИЦА ОТДЕЛЬНОЙ ФИГУРКИ =====
async function initSingleFigure() {
  const container = document.getElementById('singleFigureContainer');
  if (!container) return;
  
  const urlParams = new URLSearchParams(location.search);
  const id = urlParams.get('id');
  const manufacturer = urlParams.get('manufacturer');
  
  const currentLang = localStorage.getItem("lang") || "ru";
  
  if (!id || !manufacturer) {
    container.innerHTML = `<p class="error-message">${currentLang === 'ru' ? 'Фигурка не найдена' : 'Figure not found'}</p>`;
    return;
  }
  
  try {
    const res = await fetch(`${BASE_URL}/data/singles/${manufacturer}.json`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arr = await res.json();
    
    const figure = arr.find(f => f.id === id);
    if (!figure) {
      container.innerHTML = `<p class="error-message">${currentLang === 'ru' ? 'Фигурка не найдена' : 'Figure not found'}</p>`;
      return;
    }
    
    const manufacturers = await loadManufacturers();
    const manufacturerName = manufacturers[manufacturer]?.[currentLang] || manufacturer;
    
    const name = currentLang === 'en' && figure.name_en ? figure.name_en : figure.name;
    const description = currentLang === 'en' 
      ? (figure.description_en || figure.description || '')
      : (figure.description || '');
    
    const imageUrl = figure.image ? `${BASE_URL}/${figure.image}` : 'images/placeholder.svg';
    const figureCode = figure.code || '';
    const isForsale = figure.forsale === true;
    const price = figure.price || '';
    const avitoLink = figure.avito || '#';
    const condition = currentLang === 'en' ? figure.condition_en : figure.condition;
    const figureYear = figure.year || '';
	    const figureForsaleDate = figure.forsale_date || '';
    
    const galleryImages = [imageUrl];
    const figureInserts = Array.isArray(figure.inserts) ? figure.inserts : (figure.insert ? [figure.insert] : []);
    figureInserts.forEach(insert => {
      if (insert.image) galleryImages.push(`${BASE_URL}/${insert.image}`);
    });
    
    window.seriesGalleryImages = galleryImages;
    window.seriesGalleryTitles = [
      isDefaultName(figure, 'figure') ? '' : name,
      figure.insert ? ((currentLang === 'en' && figure.insert.name_en ? figure.insert.name_en : figure.insert.name) || '') : ''
    ];
    
    // ===== БЛОК ПРОДАЖИ =====
    let saleBlockHtml = '';
    if (isForsale) {
      if (avitoLink && avitoLink !== '#') {
        saleBlockHtml = `
          <a href="${escapeHtml(avitoLink)}" class="figure-btn figure-btn-buy" target="_blank" rel="noopener noreferrer">
            🛒 ${currentLang === 'ru' ? 'Купить' : 'Buy'}${price ? ' · ' + escapeHtml(price) : ''}
          </a>
        `;
      } else {
        saleBlockHtml = `
          <span class="figure-btn figure-btn-disabled">
            🛒 ${currentLang === 'ru' ? 'В продаже, ссылки нет' : 'For sale, no link'}
          </span>
        `;
      }
    }
    
    // ===== БЛОК ВКЛАДЫША =====
    let insertBlockHtml = '';
    
    // figureInserts уже объявлена выше (при сборке галереи)

    if (figureInserts.length > 0) {
      figureInserts.forEach((insert, idx) => {
        const insertName = currentLang === 'en' && insert.name_en ? insert.name_en : (insert.name || '');
        const insertCode = insert.code || '';
        const insertImgUrl = insert.image ? `${BASE_URL}/${insert.image}` : 'images/placeholder.svg';
        const insertGalleryIdx = galleryImages.length; // индекс в галерее
        galleryImages.push(insertImgUrl);
        
        insertBlockHtml += `
          <div class="single-insert-block" style="margin-top: 20px;">
            <h3 class="single-insert-title">📄 ${currentLang === 'ru' ? 'Вкладыш' : 'Insert'} ${figureInserts.length > 1 ? (idx + 1) : ''}</h3>
            <div class="single-insert-content">
              <div class="single-insert-image-wrap">
                <img src="${insertImgUrl}" 
                     alt="${escapeHtml(insertName)}" 
                     class="single-insert-image" 
                     onclick="openLightbox(${insertGalleryIdx}, window.seriesGalleryImages, window.seriesGalleryTitles)"
                     onerror="this.src='images/placeholder.svg'">
              </div>
              <div class="single-insert-info">
                ${insertName ? `<div class="single-insert-name">${escapeHtml(insertName)}</div>` : ''}
                ${insertCode ? `<div class="single-insert-code">${escapeHtml(insertCode)}</div>` : ''}
              </div>
            </div>
          </div>
        `;
      });
    } else {
      insertBlockHtml = `
        <div class="single-insert-block single-insert-empty">
          <span class="single-insert-empty-icon">📄</span>
          <span class="single-insert-empty-text">${currentLang === 'ru' ? 'Вкладыш не добавлен' : 'Insert not added'}</span>
        </div>
      `;
    }
    
    // ===== НИЖНИЙ БЛОК =====
    let descriptionBlockHtml = '';
    if (condition) {
      descriptionBlockHtml += `
        <div class="figure-condition">
          <span class="condition-icon">⚠️</span>
          <span class="condition-text">${escapeHtml(condition)}</span>
        </div>
      `;
    }
    if (description) {
      descriptionBlockHtml += `
        <div class="figure-description">
          <p>${escapeHtml(description).replace(/&lt;br&gt;/g, '<br>')}</p>
        </div>
      `;
    }
    
    // ===== РЕНДЕР =====
    container.innerHTML = `
      <div class="figure-container">
        <h1 class="figure-title">${escapeHtml(name)}</h1>
        <div class="figure-content">
          
          <!-- Верхний ряд -->
          <div class="figure-top-row">
            <div class="figure-image-wrapper">
              <img src="${imageUrl}" 
                   alt="${escapeHtml(name)}" 
                   class="figure-image" 
                   onclick="openLightbox(0, window.seriesGalleryImages, window.seriesGalleryTitles)"
                   onerror="this.src='images/placeholder.svg'">
              <div class="figure-type-badge">
                🎎 ${currentLang === 'ru' ? 'Фигурка' : 'Figure'}
              </div>
            </div>
            
            <div class="figure-insert-right">
              ${insertBlockHtml}
            </div>
          </div>
          
          <!-- Кнопка -->
          <div class="figure-sale-block">
            ${saleBlockHtml}
          </div>
          
          <!-- Низ -->
          <div class="figure-bottom">
            <div class="figure-meta">
              <div class="figure-meta-item">
                <span class="meta-icon">📦</span>
                <span class="meta-link" style="color: var(--muted); font-style: italic;">
                  ${currentLang === 'ru' ? 'Без серии' : 'No series'}
                </span>
              </div>
              <div class="figure-meta-item">
                <span class="meta-icon">🏭</span>
                <a href="figures.html?manufacturer=${escapeHtml(manufacturer)}" class="meta-link">${escapeHtml(manufacturerName)}</a>
              </div>
              <div class="figure-meta-item">
                <span class="meta-icon">📅</span>
                <span>${escapeHtml(figureYear)}</span>
              </div>
              ${figureCode ? `
                <div class="figure-meta-item">
                  <span class="meta-icon">📇</span>
                  <span class="figure-code-value copyable-code" data-code="${escapeHtml(figureCode)}" title="Нажмите, чтобы скопировать">${escapeHtml(figureCode)}</span>
                </div>
              ` : ''}
              ${figure.code2 ? `
                <div class="figure-meta-item">
                  <span class="meta-icon">📇</span>
                  <span class="figure-code-value copyable-code" data-code="${escapeHtml(figure.code2)}" title="Нажмите, чтобы скопировать">${escapeHtml(figure.code2)}</span>
                </div>
              ` : ''}
            </div>
            
            ${descriptionBlockHtml}
          </div>
          
        </div>
      </div>
    `;
    
    applyTranslations();
  } catch (error) {
    console.error('Ошибка загрузки фигурки:', error);
    container.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}

// ===== СТРАНИЦА «МОЙ СБОР» (collection-series.html) =====
async function initCollectionSeries() {
  const container = document.getElementById('collectionSeriesContainer');
  if (!container) return;

  const currentLang = localStorage.getItem('lang') || 'ru';
  const seriesId = new URLSearchParams(location.search).get('id');

  if (!seriesId) {
    container.innerHTML = `<p class="error-message">${currentLang === 'ru' ? 'Серия не указана' : 'Series not specified'}</p>`;
    return;
  }

  try {
    const series = await loadSeriesById(seriesId);
    if (!series || series.visible === false) {
      container.innerHTML = `<p class="error-message">${currentLang === 'ru' ? 'Серия не найдена' : 'Series not found'}</p>`;
      return;
    }

    const manufacturers = await loadManufacturers();
    const manufacturerName = manufacturers[series.manufacturer]?.[currentLang] || series.manufacturer;
    const name = currentLang === 'en' && series.name_en ? series.name_en : series.name;
    const coverUrl = series.cover ? `${BASE_URL}/${series.cover}` : 'images/placeholder.svg';

    // ===== 1. СНАЧАЛА СЧИТАЕМ ВСЁ =====
    function countGroup(items) {
      let owned1 = 0, total1 = 0, owned2 = 0, total2 = 0;
      (items || []).forEach(it => {
        total1 += 1;
        if (it.owned === true) owned1 += 1;
        if (it.code2) {
          total2 += 1;
          if (it.owned2 === true) owned2 += 1;
        }
      });
      return { owned1, total1, owned2, total2 };
    }

    const figs = countGroup(series.figures);
    const exts = countGroup(series.extras);
    const vars = countGroup(series.variants);

    const owned1All = figs.owned1 + exts.owned1 + vars.owned1;
    const total1All = figs.total1 + exts.total1 + vars.total1;
    const owned2All = figs.owned2 + exts.owned2 + vars.owned2;
    const total2All = figs.total2 + exts.total2 + vars.total2;

    const ownedAll = owned1All + owned2All;
    const totalAll = total1All + total2All;
    const percentAll = totalAll > 0 ? Math.round((ownedAll / totalAll) * 100) : 0;
    const missingAll = Math.max(0, totalAll - ownedAll);
    
    // Флаг полного сбора
    const isCompleteAll = totalAll > 0 && ownedAll === totalAll;

    // ===== 2. ОБНОВЛЯЕМ ПРЕВЬЮ (OG-ТЕГИ) =====
    document.title = `${name} — Мой сбор — Капсула`;
    
    function setMeta(property, content) {
      let el = document.querySelector(`meta[property="${property}"]`) || document.querySelector(`meta[name="${property}"]`);
      if (el) el.setAttribute('content', content);
    }
    
    const previewTitle = currentLang === 'ru' ? `Мой сбор: ${name}` : `My collection: ${name}`;
    const previewDesc = currentLang === 'ru' 
      ? `Мой прогресс по серии ${name} (${series.year}). Собрано ${ownedAll} из ${totalAll} элементов.`
      : `My progress for ${name} (${series.year}). Collected ${ownedAll} of ${totalAll} items.`;
    
    setMeta('og:title', previewTitle);
    setMeta('og:description', previewDesc);
    setMeta('og:image', coverUrl);
    setMeta('twitter:title', previewTitle);
    setMeta('twitter:description', previewDesc);
    setMeta('twitter:image', coverUrl);

    // ===== 3. РЕНДЕР =====
    let html = `
      <div class="cs-header">
        <img class="cs-header-cover" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(name)}" onerror="this.src='images/placeholder.svg'">
        <div class="cs-header-info">
          <h2>${escapeHtml(name)}</h2>
          ${isCompleteAll ? `<div class="complete-badge-large">🏆 ${currentLang === 'ru' ? 'Серия полностью собрана!' : 'Series fully collected!'}</div>` : ''}
          <div class="cs-header-meta">
            <a href="catalog.html?year=${escapeHtml(series.year)}" class="series-year-link">${escapeHtml(series.year)}</a>
            <a href="catalog.html?manufacturer=${escapeHtml(series.manufacturer)}" class="series-manufacturer-link">${escapeHtml(manufacturerName)}</a>
          </div>
        </div>
      </div>
    `;

    // ===== ОБЩИЙ ПРОГРЕСС =====
    if (totalAll > 0) {
      html += `
        <div class="cs-overall">
          <div class="cs-overall-label">
            <span>${currentLang === 'ru' ? 'Прогресс серии' : 'Series progress'}</span>
            <span>${percentAll}%</span>
          </div>
          <div class="cs-overall-bar">
            <div class="cs-overall-fill" style="width:${percentAll}%"></div>
          </div>
          <div class="cs-overall-stats">
            <span>✅ ${currentLang === 'ru' ? 'Собрано' : 'Collected'}: ${ownedAll}</span>
            <span>❌ ${currentLang === 'ru' ? 'Осталось' : 'Missing'}: ${missingAll}</span>
            <span>📦 ${currentLang === 'ru' ? 'Всего' : 'Total'}: ${totalAll}</span>
          </div>
        </div>
      `;
    }

    // ===== МИНИ-ПРОГРЕССЫ ПО ТИПАМ (код 1) =====
    function buildTypeRows(g, e, v) {
      const rows = [
        { type: 'figures',  label: currentLang === 'ru' ? 'Фигурки'  : 'Figures',  owned: g.owned1, total: g.total1, icon: '📦' },
        { type: 'extras',   label: currentLang === 'ru' ? 'Допы'     : 'Extras',   owned: e.owned1, total: e.total1, icon: '🎁' },
        { type: 'variants', label: currentLang === 'ru' ? 'Варианты' : 'Variants', owned: v.owned1, total: v.total1, icon: '🎲' }
      ].filter(r => r.total > 0);
      if (rows.length === 0) return '';
      return rows.map(r => {
        const pct = Math.round((r.owned / r.total) * 100);
        return `
          <div class="type-progress-row" data-type="${r.type}">
            <span class="type-progress-label">${r.icon} ${escapeHtml(r.label)}</span>
            <div class="type-progress-bar"><div class="type-progress-fill" style="width:${pct}%"></div></div>
            <span class="type-progress-count">${r.owned} / ${r.total}</span>
            <span class="type-progress-percent">${pct}%</span>
          </div>
        `;
      }).join('');
    }

    const typeRowsHtml = buildTypeRows(figs, exts, vars);
    if (typeRowsHtml) {
      html += `<div class="cs-types"><div class="type-progress-list">${typeRowsHtml}</div></div>`;
    }

    // ===== ОТДЕЛЬНЫЙ БЛОК ПО КОДУ 2 =====
    if (total2All > 0) {
      const code2Rows = buildTypeRows(
        { owned1: figs.owned2, total1: figs.total2 },
        { owned1: exts.owned2, total1: exts.total2 },
        { owned1: vars.owned2, total1: vars.total2 }
      );
      if (code2Rows) {
        html += `
          <div class="cs-code2">
            <h3 class="cs-code2-title">🔁 ${currentLang === 'ru' ? 'Второй код' : 'Second code'}</h3>
            <div class="type-progress-list">${code2Rows}</div>
          </div>
        `;
      }
    }

    // ===== ВСЕ ПОЗИЦИИ С ПОДСВЕТКОЙ =====
    function buildItemChip(item, codeValue, isOwned, isCode2) {
      const itemName = currentLang === 'en' && item.name_en ? item.name_en : (item.name || '');
      const code = codeValue || '';
      const cls = isOwned ? 'cs-item--owned' : 'cs-item--missing';
      const cls2 = isCode2 ? ' cs-item--code2' : '';
      const imgUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
      
      return `
        <div class="cs-item ${cls}${cls2}">
          <img src="${imgUrl}" class="cs-item-thumb" loading="lazy" onerror="this.src='images/placeholder.svg'">
          <div class="cs-item-info">
            <div class="cs-item-name">${escapeHtml(itemName)}</div>
            ${code ? `<div class="cs-item-code">${escapeHtml(code)}</div>` : ''}
          </div>
          <div class="cs-item-status">${isOwned ? '✅' : '❌'}</div>
        </div>
      `;
    }

    function buildItemsGroup(items, typeLabel) {
      if (!items || items.length === 0) return '';
      const rows = [];
      
      items.forEach(it => {
        // Добавляем строку для первого кода
        rows.push(buildItemChip(it, it.code, it.owned === true, false));
        
        // Если есть второй код, добавляем отдельную строку под ним
        if (it.code2) {
          rows.push(buildItemChip(it, it.code2, it.owned2 === true, true));
        }
      });
      
      if (rows.length === 0) return '';
      
      return `
        <div class="cs-items-group">
          <div class="cs-items-group-title">${escapeHtml(typeLabel)}</div>
          <div class="cs-items-list-vertical">${rows.join('')}</div>
        </div>
      `;
    }

    const groupsHtml = [
      buildItemsGroup(series.figures,  currentLang === 'ru' ? 'Фигурки'  : 'Figures'),
      buildItemsGroup(series.extras,   currentLang === 'ru' ? 'Допы'     : 'Extras'),
      buildItemsGroup(series.variants, currentLang === 'ru' ? 'Варианты' : 'Variants')
    ].join('');

    if (groupsHtml) {
      html += `
        <div class="cs-items">
          <h3 class="cs-items-title">${currentLang === 'ru' ? 'Все позиции' : 'All items'}</h3>
          ${groupsHtml}
        </div>
      `;
    }

    // ===== КНОПКА НА ПОЛНУЮ СТРАНИЦУ =====
    html += `
      <div class="cs-actions">
        <a href="series.html?id=${encodeURIComponent(series.id)}" class="cs-full-link">
          ${currentLang === 'ru' ? 'Открыть полную страницу серии' : 'Open full series page'} →
        </a>
      </div>
    `;

    container.innerHTML = html;
    applyTranslations();
  } catch (error) {
    console.error('Ошибка загрузки моего сбора:', error);
    container.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}

// ===== СТРАНИЦА ХРОНОЛОГИИ =====
async function initTimeline() {
  const container = document.getElementById('timelineContainer');
  const pageSubtitle = document.getElementById('timelineSubtitle');
  if (!container) return;

  const currentLang = localStorage.getItem("lang") || "ru";

  try {
    // 1. Грузим index.json + manufacturers.json
    const [data, manufacturers] = await Promise.all([
      loadData(),
      loadManufacturers()
    ]);

    // 2. Фильтруем скрытые
    const allSeries = data.filter(s => s.visible !== false);

    // 3. Собираем уникальных производителей, у которых есть серии
    const uniqueManufacturers = [...new Set(allSeries.map(s => s.manufacturer))];
    const sortedManufacturers = manufacturerOrder.filter(m => uniqueManufacturers.includes(m));

    let currentManufacturer = 'all';

    // 4. Рисуем фильтр
    const filterGroup = document.getElementById('timelineFilterGroup');
    if (filterGroup) {
      filterGroup.innerHTML = '';
      
      const allBtn = document.createElement('button');
      allBtn.className = 'filter-btn active';
      allBtn.dataset.filter = 'all';
      allBtn.textContent = currentLang === 'ru' ? 'Все' : 'All';
      filterGroup.appendChild(allBtn);

      sortedManufacturers.forEach(m => {
        const displayName = manufacturers[m]?.[currentLang] || m;
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.dataset.filter = m;
        btn.textContent = displayName;
        filterGroup.appendChild(btn);
      });

      filterGroup.querySelectorAll('.filter-btn').forEach(btn => {
        btn.onclick = () => {
          filterGroup.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentManufacturer = btn.dataset.filter;
          render();
        };
      });
    }

    // 5. Рендер
    function render() {
      let list = [...allSeries];
      if (currentManufacturer !== 'all') {
        list = list.filter(s => s.manufacturer === currentManufacturer);
      }

      // Группируем по годам
      const byYear = new Map();
      list.forEach(s => {
        const y = parseInt(s.year) || 0;
        if (!byYear.has(y)) byYear.set(y, []);
        byYear.get(y).push(s);
      });

      // Сортируем годы по возрастанию
      const years = [...byYear.keys()].sort((a, b) => a - b);

      // Счётчик
      if (pageSubtitle) {
        const totalSeries = list.length;
        const totalYears = years.length;
        pageSubtitle.textContent = currentLang === 'ru'
          ? `Серий: ${totalSeries} · Годов: ${totalYears}`
          : `Series: ${totalSeries} · Years: ${totalYears}`;
      }

      if (list.length === 0) {
        container.innerHTML = `<p class="empty-message">${currentLang === 'ru' ? 'Ничего не найдено' : 'Nothing found'}</p>`;
        return;
      }

      // Рендер
      let html = '';
      years.forEach(year => {
        const series = byYear.get(year).sort((a, b) => {
          // Внутри года сортируем по имени
          const nameA = (currentLang === 'en' && a.name_en ? a.name_en : a.name).toLowerCase();
          const nameB = (currentLang === 'en' && b.name_en ? b.name_en : b.name).toLowerCase();
          return nameA.localeCompare(nameB);
        });

        html += `
          <div class="timeline-year-block">
            <div class="timeline-year">${year}</div>
            <div class="timeline-series-grid">
              ${series.map(s => {
                const name = currentLang === 'en' && s.name_en ? s.name_en : s.name;
                const manufacturerName = manufacturers[s.manufacturer]?.[currentLang] || s.manufacturer;
                const imageUrl = s.cover ? `${BASE_URL}/${s.cover}` : 'images/placeholder.svg';
                return `
                  <a href="series.html?id=${escapeHtml(s.id)}" class="timeline-series-card">
                    <div class="timeline-series-image">
                      <img src="${imageUrl}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.src='images/placeholder.svg'">
                    </div>
                    <div class="timeline-series-info">
                      <div class="timeline-series-name">${escapeHtml(name)}</div>
                      <div class="timeline-series-meta">${escapeHtml(manufacturerName)}</div>
                    </div>
                  </a>
                `;
              }).join('')}
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
      applyTranslations();
    }

    render();
  } catch (error) {
    console.error('Ошибка загрузки хронологии:', error);
    container.innerHTML = `<p class="error-message">❌ ${currentLang === 'ru' ? 'Ошибка загрузки' : 'Loading error'}</p>`;
  }
}

// ===== ОБРАБОТКА ГЛУБОКИХ ССЫЛОК =====
function handleDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    
    const hash = window.location.hash;
    const figureMatch = hash.match(/figure-([^&]+)/);
    
    if (id) {
        setTimeout(() => {
            window.location.href = `series.html?id=${id}`;
        }, 100);
        return true;
    }
    
    if (figureMatch) {
        const figureId = figureMatch[1];
        showSuccess(`🔍 Открыта фигурка: ${figureId}`);
        return true;
    }
    
    return false;
}

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
        handleDeepLink();
    }
});

// ============================================================
// LAZY VIDEO: iframe создаётся только после клика
// ============================================================
document.addEventListener('click', function(e) {
  const playBtn = e.target.closest('.video-lazy-play');
  const lazyBox = e.target.closest('.video-lazy');
  if (!lazyBox) return;
  if (!playBtn && !e.target.classList.contains('video-lazy-thumb') && !e.target.classList.contains('video-lazy-thumb-vk')) return;
  if (lazyBox.dataset.loaded === '1') return;

  const provider = lazyBox.dataset.provider;
  let iframeSrc = '';

  if (provider === 'youtube') {
    const id = lazyBox.dataset.videoId;
    if (!id) return;
    iframeSrc = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
  } else if (provider === 'vk') {
    const oid = lazyBox.dataset.oid;
    const id = lazyBox.dataset.id;
    if (!oid || !id) return;
    iframeSrc = `https://vk.com/video_ext.php?oid=${oid}&id=${id}&hd=2&autoplay=1`;
  } else {
    return;
  }

  lazyBox.dataset.loaded = '1';
  lazyBox.innerHTML = `
    <iframe src="${iframeSrc}"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowfullscreen
            loading="lazy">
    </iframe>
  `;
});

// ===== INIT =====
async function runInit() {
  initLangFromUrl();
  const path = window.location.pathname;
  const filename = path.split('/').pop() || 'index.html';
  
  try {
    await loadManufacturers();
    
    if (filename === 'catalog.html') {
      initCatalog();
    } else if (filename === 'series.html') {
      initSeries();
    } else if (filename === 'single-figure.html') {
      initSingleFigure();
    } else if (filename === 'figure.html') {
      initFigure();
    } else if (filename === 'lot.html') {
      initLot();
    } else if (filename === 'mycollection.html') {
      initMyCollection();
    } else if (filename === 'collection-series.html') {
      initCollectionSeries();
    } else if (filename === 'forsale.html') {
      initForSale();
    } else if (filename === 'wanted.html') {
      initWanted();
    } else if (filename === 'same-figures.html') {
      initSameFigures();
    } else if (filename === 'all-duplicates.html') {
      initAllDuplicates();
    } else if (filename === 'timeline.html') {
      initTimeline();
    } else if (filename === 'figures.html') {
      initFigures();
    } else if (filename === 'videos.html') {
      initVideos();
    } else if (filename === 'about.html') {
      initAbout();
    } else {
      initHome();
    }
    
    initTheme();
    applyTranslations();
  } catch (error) {
    console.error('Ошибка инициализации:', error);
    showError('Произошла ошибка при загрузке страницы');
  }
}

// Запускаем: если DOM ещё грузится — по событию,
// если уже готов (скрипт в конце body) — сразу
// ===== КОПИРОВАНИЕ КОДА ФИГУРКИ ПРИ КЛИКЕ (везде) =====
document.addEventListener('click', function(e) {
  // Ищем ближайший элемент с кодом из разрешённых классов
  const codeEl = e.target.closest(
    '.copyable-code, .figure-code-value, .figure-catalog-code, .tag-code, .same-figure-code, .single-insert-code'
  );
  if (!codeEl) return;
  // Не обрабатываем клики по ссылкам-родителям
  if (codeEl.tagName === 'A' && !codeEl.classList.contains('copyable-code')) return;

  const code = (codeEl.dataset.code || codeEl.textContent || '').trim();
  if (!code) return;
  // Пропускаем «мусорные» значения
  if (code.length < 2) return;

  e.preventDefault();
  e.stopPropagation();

  const showCopied = () => {
    const original = codeEl.textContent;
    codeEl.textContent = '✅ Скопировано';
    codeEl.classList.add('copied');
    setTimeout(() => {
      codeEl.textContent = original;
      codeEl.classList.remove('copied');
    }, 1200);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(code).then(showCopied).catch(() => fallbackCopy(code, showCopied));
  } else {
    fallbackCopy(code, showCopied);
  }
});

function fallbackCopy(text, onSuccess) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    onSuccess();
  } catch (e) {
    console.warn('Не удалось скопировать:', e);
  }
}

// ============================================================
// ЧЕК-ЛИСТ КОЛЛЕКТОРA: «МОЙ ПОИСК»
// ============================================================

async function openWantedList(seriesId) {
  const currentLang = localStorage.getItem("lang") || "ru";
  const series = await loadSeriesById(seriesId);
  if (!series) return;

  // Загружаем и мигрируем сохранённые статусы
  const oldKey = `wantedList_${seriesId}`;
  const storageKey = `wantedList_v2_${seriesId}`;
  let statuses = {};
  
  try {
    const savedV2 = localStorage.getItem(storageKey);
    if (savedV2) {
      statuses = JSON.parse(savedV2);
    } else {
      // Миграция со старого формата
      const savedOld = JSON.parse(localStorage.getItem(oldKey) || '{}');
      Object.keys(savedOld).forEach(itemId => {
        const s = savedOld[itemId];
        if (typeof s === 'object' && s !== null) {
          statuses[itemId] = { code1: s };
        }
      });
      localStorage.setItem(storageKey, JSON.stringify(statuses));
    }
  } catch (e) { statuses = {}; }

  // Собираем элементы: фигурки, допы, варианты
  const allItems = [
    ...(series.figures  || []).map(f => ({ ...f, _type: 'figure'  })),
    ...(series.extras   || []).map(f => ({ ...f, _type: 'extra'   })),
    ...(series.variants || []).map(f => ({ ...f, _type: 'variant' }))
  ];

  if (allItems.length === 0) {
    showError(currentLang === 'ru' ? 'В этой серии нет фигурок для поиска' : 'No figures in this series for wanted list');
    return;
  }

  const statusLabels = {
    'need':  { icon: '🔍', label_ru: 'Ищу',      label_en: 'Looking', color: '#ef4444' },
    'trade': { icon: '🔄', label_ru: 'На обмен', label_en: 'Trade',   color: '#f59e0b' }
  };

  const modal = document.createElement('div');
  modal.className = 'wanted-modal';
  modal.dataset.storageKey = storageKey;
  
  modal.innerHTML = `
    <div class="wanted-modal-content">
      <button type="button" class="wanted-modal-close">×</button>
      <h2>${currentLang === 'ru' ? 'Мой поиск' : 'My wanted list'}</h2>
      <p class="wanted-modal-subtitle">${escapeHtml(currentLang === 'en' && series.name_en ? series.name_en : series.name)}</p>
      <p class="wanted-modal-hint">
        ${currentLang === 'ru' 
          ? 'Отметьте статус для каждого кода отдельно. Можно одновременно «Имеется» и «На обмен».' 
          : 'Set a status for each code separately. You can combine "Have" and "Trade".'}
      </p>
      <div class="wanted-list">
        ${allItems.map((item, idx) => {
          const itemName = currentLang === 'en' && item.name_en ? item.name_en : item.name;
          const itemImage = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
          
          // Генерируем кнопки для одного набора статусов
          const renderStatusButtons = (itemId, codeSuffix) => {
            const curStatus = (statuses[itemId] && statuses[itemId][codeSuffix]) || {};
            return Object.entries(statusLabels).map(([key, val]) => `
              <button type="button" 
                      class="wanted-btn ${curStatus[key] ? 'active' : ''}" 
                      data-status="${key}" 
                      data-item="${escapeHtml(itemId)}"
                      data-code="${codeSuffix}"
                      style="--btn-color: ${val.color}">
                <span class="wanted-btn-icon">${val.icon}</span>
                <span class="wanted-btn-label">${currentLang === 'ru' ? val.label_ru : val.label_en}</span>
              </button>
            `).join('');
          };

          return `
            <div class="wanted-item" data-id="${escapeHtml(item.id)}" data-type="${item._type}">
              <div class="wanted-item-info">
                <div class="wanted-item-preview-wrap" style="position:relative; flex-shrink:0;">
                  <img class="wanted-item-preview" 
                       src="${itemImage}" 
                       alt="${escapeHtml(itemName)}"
                       onerror="this.src='images/placeholder.svg'"
                       style="margin:0;">
                  <span style="position:absolute; top:-5px; left:-5px; background:var(--clay-purple); color:white; width:22px; height:22px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; box-shadow:0 2px 4px rgba(0,0,0,0.2); z-index:2;">${idx + 1}</span>
                </div>
                <div class="wanted-item-text">
                  <span class="wanted-item-name" style="margin:0;">${escapeHtml(itemName)}</span>
                </div>
              </div>
              <div class="wanted-item-statuses" style="display:flex; flex-direction:column; gap:12px; width:100%;">
                <!-- Код 1 -->
                <div class="wanted-code-row">
                  ${item.code ? `<div class="wanted-code-label">${escapeHtml(item.code)}</div>` : `<div class="wanted-code-label">${currentLang === 'ru' ? 'Без кода' : 'No code'}</div>`}
                  <div class="wanted-item-buttons">${renderStatusButtons(item.id, 'code1')}</div>
                </div>
                <!-- Код 2 -->
                ${item.code2 ? `
                <div class="wanted-code-row" style="border-top:1px dashed var(--clay-border); padding-top:12px;">
                  <div class="wanted-code-label" style="color:var(--clay-blue-dark);">${escapeHtml(item.code2)}</div>
                  <div class="wanted-item-buttons">${renderStatusButtons(item.id, 'code2')}</div>
                </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="wanted-name-field">
        <label for="wantedNameInput">
          ${currentLang === 'ru' ? 'Ваше имя (необязательно):' : 'Your name (optional):'}
        </label>
        <input 
          type="text" 
          id="wantedNameInput" 
          maxlength="20" 
          placeholder="${currentLang === 'ru' ? 'Введите имя' : 'Enter name'}"
          value="${escapeHtml(localStorage.getItem('wantedName') || '')}"
        >
      </div>

      <div class="wanted-actions">
        <button type="button" class="wanted-save-btn" id="wantedSaveBtn">
          💾 ${currentLang === 'ru' ? 'Скачать чек-лист поиска' : 'Download wanted list'}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeBtn = modal.querySelector('.wanted-modal-close');
  if (closeBtn) closeBtn.onclick = () => modal.remove();
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

  // Сохраняем имя при вводе
  const nameInput = document.getElementById('wantedNameInput');
  if (nameInput) {
    nameInput.oninput = () => localStorage.setItem('wantedName', nameInput.value.trim());
  }

  // ===== КНОПКА СКАЧИВАНИЯ =====
  const saveBtn = document.getElementById('wantedSaveBtn');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      let freshStatuses = {};
      try {
        freshStatuses = JSON.parse(localStorage.getItem(storageKey) || '{}');
      } catch (e) { freshStatuses = {}; }

      const userName = (nameInput?.value || '').trim();

      await generateWantedListImage(seriesId, allItems, freshStatuses, currentLang, userName);

      // Очищаем статусы после генерации
      localStorage.removeItem(storageKey);
      modal.remove();
    };
  }
}

// ===== ГЕНЕРАЦИЯ ИЗОБРАЖЕНИЯ СПИСКА ПОИСКА =====
async function generateWantedListImage(seriesId, items, statuses, lang, userName = '') {
  const series = await loadSeriesById(seriesId);
  if (!series) return;

  showLoadingToast(lang === 'ru' ? 'Генерация списка...' : 'Generating list...');

  try {
    const seriesName = lang === 'en' && series.name_en ? series.name_en : series.name;
    const seriesYear = series.year || '';

    // ===== РАЗДЕЛ 1: ТОЛЬКО "ИЩУ" =====
    const allItems = [];
    items.forEach(it => {
      const s = statuses[it.id] || {};
      const c1 = s.code1 || {};
      const c2 = s.code2 || {};

      // В основной список "Мой поиск" добавляем ТОЛЬКО если нажато "Ищу"
      if (c1.need) { 
        allItems.push({ ...it, _variant: 'code1', _status: c1, code: it.code });
      }
      if (c2.need) { 
        allItems.push({ ...it, _variant: 'code2', _status: c2, code: it.code2 });
      }
    });

    // ===== РАЗДЕЛ 2: ТОЛЬКО НА ОБМЕН =====
    const tradeOnly = [];
    items.forEach(it => {
      const s = statuses[it.id] || {};
      const c1 = s.code1 || {};
      const c2 = s.code2 || {};
      if (c1.trade) tradeOnly.push({ ...it, _variant: 'code1', _status: c1, code: it.code });
      if (c2.trade) tradeOnly.push({ ...it, _variant: 'code2', _status: c2, code: it.code2 });
    });

    // ===== ГРУППИРУЕМ ПО ТИПАМ =====
    function splitByType(arr) {
      return {
        figure:  arr.filter(x => x._type === 'figure'),
        extra:   arr.filter(x => x._type === 'extra'),
        variant: arr.filter(x => x._type === 'variant')
      };
    }

    const mainGroups = splitByType(allItems);
    const tradeGroups = splitByType(tradeOnly);

    // ===== ЗАГРУЖАЕМ КАРТИНКИ =====
    const imageMap = new Map();
    for (const item of allItems) {
      const imageUrl = item.image ? `${BASE_URL}/${item.image}` : 'images/placeholder.svg';
      const img = await loadImage(imageUrl);
      imageMap.set(item.id, img || createEmptyImage());
    }

    // ===== РАЗМЕРЫ =====
    const itemsPerRow = 6;
    const itemSize = 200;
    const itemGap = 16;
    const padding = 36;
    const headerHeight = 260;
    const footerHeight = 70;
    const qrSize = 180;
    const labelGap = 8;
    const codeRowHeight = 42;
    const nameRowHeight = 46;
    const stripeHeight = 30;
    const sectionHeaderHeight = 70;
    const dividerHeight = 60;

    // ===== ПАЛИТРА =====
    const PALETTE = {
      primary: '#4f46e5',
      primaryLight: '#818cf8',
      primaryDark: '#4338ca',
      darkMain: '#3730a3',
      darkLight: '#4338ca',
      tradeMain: '#2563eb',
      tradeLight: '#3b82f6',
      text: '#1e1b4b',
      textMuted: '#64748b',
      white: '#ffffff',
      cardBorder: '#c7d2fe',
      nameBg: '#eff6ff',
      nameBorder: '#93c5fd',
      nameText: '#1e40af'
    };

    // ===== ЦВЕТА ПО ТИПУ =====
    const typeColors = {
      figure: {
        main: '#4f46e5',
        light: '#eef2ff',
        border: '#a5b4fc',
        label: lang === 'en' ? 'FIGURE' : 'ФИГУРКА'
      },
      extra: {
        main: '#047857',
        light: '#d1fae5',
        border: '#34d399',
        label: lang === 'en' ? 'EXTRA' : 'ДОП'
      },
      variant: {
        main: '#d97706',
        light: '#fef3c7',
        border: '#fbbf24',
        label: lang === 'en' ? 'VARIANT' : 'ВАРИАНТ'
      }
    };

    const totalWidth = padding * 2 + itemsPerRow * itemSize + (itemsPerRow - 1) * itemGap;
    const cellHeight = stripeHeight + itemSize + labelGap + codeRowHeight + labelGap + nameRowHeight;

    function calcGroupsHeight(groups) {
      let h = 0;
      const order = ['figure', 'extra', 'variant'];
      const visible = order.filter(k => groups[k].length > 0);
      visible.forEach((k, idx) => {
        const rows = Math.ceil(groups[k].length / itemsPerRow);
        h += rows * cellHeight + (rows - 1) * itemGap;
        if (idx < visible.length - 1) h += 20;
      });
      return h;
    }

    let totalHeight = padding + headerHeight;
    totalHeight += sectionHeaderHeight;
    totalHeight += calcGroupsHeight(mainGroups);

    const hasTradeSection = tradeOnly.length > 0;
    if (hasTradeSection) {
      totalHeight += dividerHeight;
      totalHeight += sectionHeaderHeight;
      totalHeight += calcGroupsHeight(tradeGroups);
    }

    totalHeight += 20 + footerHeight + padding;

    // ===== CANVAS =====
    const SCALE = 1.5;
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth * SCALE;
    canvas.height = totalHeight * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(SCALE, SCALE);

    // ===== ФОН =====
    const bgGrad = ctx.createLinearGradient(0, 0, totalWidth, totalHeight);
    bgGrad.addColorStop(0, '#fefce8');
    bgGrad.addColorStop(0.5, '#f5f3ff');
    bgGrad.addColorStop(1, '#ecfeff');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    const blob1 = ctx.createRadialGradient(totalWidth - 150, 150, 0, totalWidth - 150, 150, 400);
    blob1.addColorStop(0, 'rgba(129, 140, 248, 0.15)');
    blob1.addColorStop(1, 'rgba(129, 140, 248, 0)');
    ctx.fillStyle = blob1;
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    const blob2 = ctx.createRadialGradient(150, totalHeight - 150, 0, 150, totalHeight - 150, 400);
    blob2.addColorStop(0, 'rgba(34, 211, 238, 0.10)');
    blob2.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    // ===== ЛОГОТИП =====
    const logoImage = await loadImage(`${BASE_URL}/images/logo.webp`);
    const logoSize = 150;
    const logoX = (totalWidth - logoSize) / 2 + 60;
    const logoY = padding + 5;

    if (logoImage && logoImage.complete && logoImage.naturalWidth > 0) {
      const iw = logoImage.naturalWidth;
      const ih = logoImage.naturalHeight;
      let dw, dh;
      if (iw > ih) { dw = logoSize; dh = (ih / iw) * logoSize; }
      else { dh = logoSize; dw = (iw / ih) * logoSize; }
      ctx.drawImage(logoImage, logoX + (logoSize - dw) / 2, logoY + (logoSize - dh) / 2, dw, dh);
    }

    // ===== НАЗВАНИЕ СЕРИИ =====
    const titleY = padding + 20;
    ctx.fillStyle = PALETTE.primary;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(padding, titleY, 6, 50, 3);
    else ctx.rect(padding, titleY, 6, 50);
    ctx.fill();

    ctx.font = `bold 40px Inter, system-ui`;
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const titleBoxX = padding + 22;
    const logoLeftEdge = logoX - 20;
    const titleBoxWidth = logoLeftEdge - titleBoxX;

    const titleWords = String(seriesName || 'Checklist').split(' ');
    const titleLines = [];
    let currentTitleLine = '';
    for (const word of titleWords) {
      const testLine = currentTitleLine ? currentTitleLine + ' ' + word : word;
      if (ctx.measureText(testLine).width > titleBoxWidth && currentTitleLine) {
        titleLines.push(currentTitleLine);
        currentTitleLine = word;
      } else currentTitleLine = testLine;
    }
    if (currentTitleLine) titleLines.push(currentTitleLine);

    const displayTitleLines = titleLines.slice(0, 3);
    let titleRowY = titleY - 3;
    displayTitleLines.forEach((line, idx) => ctx.fillText(line, titleBoxX, titleRowY + idx * 50));

    const titleBlockHeight = displayTitleLines.length * 50;
    const yearY = titleRowY + titleBlockHeight + 10;

    // ===== ГОД =====
    if (seriesYear) {
      ctx.font = `bold 28px Inter, system-ui`;
      ctx.fillStyle = PALETTE.primary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(seriesYear), titleBoxX, yearY);
    }

    // ===== QR-КОД =====
    const qrImage = await loadImage(`${BASE_URL}/images/qrcodesite.png`);
    const qrX = totalWidth - padding - qrSize;
    const qrY = padding + 10;

    ctx.save();
    ctx.shadowColor = 'rgba(79, 70, 229, 0.15)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 20);
    else ctx.rect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = PALETTE.cardBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28, 20);
    else ctx.rect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
    ctx.stroke();

    if (qrImage && qrImage.complete && qrImage.naturalWidth > 0) {
      ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
    } else {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(qrX, qrY, qrSize, qrSize);
      ctx.fillStyle = PALETTE.primary;
      ctx.font = 'bold 60px Inter, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('QR', qrX + qrSize/2, qrY + qrSize/2);
    }

    // ============================================================
    // ФУНКЦИЯ ОТРИСОВКИ ЗАГОЛОВКА РАЗДЕЛА
    // ============================================================
    function drawSectionHeader(text, subtitle, y, color1, color2) {
      const fullText = subtitle ? `${text} — ${subtitle}` : text;
      ctx.font = 'bold 22px Inter, system-ui';
      const textW = ctx.measureText(fullText).width;
      const headerW = textW + 70;
      const headerH = 46;

      const grad = ctx.createLinearGradient(padding, y, padding + headerW, y + headerH);
      grad.addColorStop(0, color1);
      grad.addColorStop(1, color2);

      // Тень
      ctx.save();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(padding, y + 4, headerW, headerH, 23);
      else ctx.rect(padding, y + 4, headerW, headerH);
      ctx.fill();
      ctx.restore();

      // Плашка
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(padding, y, headerW, headerH, 23);
      else ctx.rect(padding, y, headerW, headerH);
      ctx.fill();

      // Текст
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fullText, padding + headerW / 2, y + headerH / 2 + 1);

      return y + sectionHeaderHeight;
    }

    // ============================================================
    // ФУНКЦИЯ ОТРИСОВКИ ОДНОЙ КАРТОЧКИ
    // ============================================================
    function drawCell(x, y, item, num, forceOpaque = false) {
      const tc = typeColors[item._type] || typeColors.figure;
      const status = item._status || {};
      const isSelected = status.have || status.need || status.trade;

      // ===== ПРОЗРАЧНОСТЬ =====
      const contentAlpha = forceOpaque ? 1 : (status.need ? 1 : 0.2);

      // ===== ВЕРХНЯЯ ПОЛОСКА (непрозрачная всегда) =====
      const stripeY = y;
      const stripeH = stripeHeight;

      ctx.save();
      ctx.fillStyle = tc.main;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, stripeY + 2, itemSize, stripeH, [12, 12, 0, 0]);
      else ctx.rect(x, stripeY, itemSize, stripeH);
      ctx.fill();
      ctx.restore();

      const stripeGrad = ctx.createLinearGradient(x, stripeY, x + itemSize, stripeY + stripeH);
      stripeGrad.addColorStop(0, tc.main);
      stripeGrad.addColorStop(1, tc.border);

      ctx.fillStyle = stripeGrad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, stripeY, itemSize, stripeH, [12, 12, 0, 0]);
      else ctx.rect(x, stripeY, itemSize, stripeH);
      ctx.fill();

      ctx.font = 'bold 12px Inter, system-ui';
      ctx.fillStyle = PALETTE.white;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tc.label, x + itemSize / 2, stripeY + stripeH / 2 + 1);

      // ===== КАРТОЧКА ФОТО (непрозрачная всегда) =====
      const photoY = stripeY + stripeH;
      const photoH = itemSize;

      ctx.save();
      ctx.shadowColor = 'rgba(79, 70, 229, 0.12)';
      ctx.shadowBlur = 15;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, photoY, itemSize, photoH, [0, 0, 12, 12]);
      else ctx.rect(x, photoY, itemSize, photoH);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = tc.border;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, photoY, itemSize, photoH, [0, 0, 12, 12]);
      else ctx.rect(x, photoY, itemSize, photoH);
      ctx.stroke();

      // ===== СОДЕРЖИМОЕ С ПРОЗРАЧНОСТЬЮ =====
      ctx.save();
      ctx.globalAlpha = contentAlpha;

      // Внутренний градиент
      const innerPad = 4;
      const innerW = itemSize - innerPad * 2;
      const innerH = photoH - innerPad * 2;

      const photoBgGrad = ctx.createLinearGradient(x, photoY, x + itemSize, photoY + photoH);
      photoBgGrad.addColorStop(0, '#f8fafc');
      photoBgGrad.addColorStop(0.5, '#f1f5f9');
      photoBgGrad.addColorStop(1, '#e0e7ff');

      ctx.fillStyle = photoBgGrad;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x + innerPad, photoY + innerPad, innerW, innerH, 8);
      else ctx.rect(x + innerPad, photoY + innerPad, innerW, innerH);
      ctx.fill();

      // Фото
      const img = imageMap.get(item.id);
      if (img && img.complete && img.naturalWidth > 0) {
        const maxImgW = innerW - 8;
        const maxImgH = innerH - 8;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const ratio = Math.min(maxImgW / iw, maxImgH / ih);
        const dw = iw * ratio;
        const dh = ih * ratio;
        const imgX = x + (itemSize - dw) / 2;
        const imgY = photoY + (photoH - dh) / 2;

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x + innerPad, photoY + innerPad, innerW, innerH, 8);
        else ctx.rect(x + innerPad, photoY + innerPad, innerW, innerH);
        ctx.clip();
        ctx.drawImage(img, imgX, imgY, dw, dh);
        ctx.restore();
      } else {
        ctx.font = '40px Inter';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + itemSize/2, photoY + photoH/2);
      }

      // Водяной знак
      ctx.save();
      ctx.globalAlpha = contentAlpha * 0.35;
      ctx.translate(x + itemSize/2, photoY + photoH/2);
      ctx.rotate(-Math.PI / 4);
      ctx.font = `bold ${Math.floor(itemSize * 0.14)}px Inter, system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.white;
      ctx.strokeText('MANSUR', 0, 0);
      ctx.fillStyle = tc.main;
      ctx.fillText('MANSUR', 0, 0);
      ctx.restore();

      // ===== НОМЕР =====
      const labelY = photoY + photoH + labelGap;
      const numCircleR = 19;
      const numCX = x + numCircleR;

      const numGrad = ctx.createLinearGradient(numCX - numCircleR, labelY + numCircleR, numCX + numCircleR, labelY + numCircleR * 3);
      numGrad.addColorStop(0, PALETTE.primary);
      numGrad.addColorStop(1, PALETTE.primaryLight);

      ctx.save();
      ctx.fillStyle = PALETTE.primaryDark;
      ctx.beginPath();
      ctx.arc(numCX, labelY + numCircleR + 3, numCircleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = numGrad;
      ctx.beginPath();
      ctx.arc(numCX, labelY + numCircleR, numCircleR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.white;
      ctx.font = 'bold 20px Inter, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), numCX, labelY + numCircleR + 1);

      // ===== КОД =====
      const itemCode = item.code && item.code.trim() ? item.code : '';
      const codeX = x + numCircleR * 2 + 8;
      const codeW = itemSize - (numCircleR * 2) - 8;
      const codeH = codeRowHeight;

      ctx.save();
      ctx.fillStyle = PALETTE.cardBorder;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(codeX, labelY + 2, codeW, codeH, 10);
      else ctx.rect(codeX, labelY + 2, codeW, codeH);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#eef2ff';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(codeX, labelY, codeW, codeH, 10);
      else ctx.rect(codeX, labelY, codeW, codeH);
      ctx.fill();

      ctx.strokeStyle = PALETTE.primary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(codeX, labelY, codeW, codeH, 10);
      else ctx.rect(codeX, labelY, codeW, codeH);
      ctx.stroke();

      if (itemCode) {
        let displayCode = itemCode;
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        while (ctx.measureText(displayCode).width > codeW - 16 && displayCode.length > 3) {
          displayCode = displayCode.substring(0, displayCode.length - 1);
        }
        if (displayCode !== itemCode) {
          displayCode = displayCode.substring(0, displayCode.length - 1) + '…';
        }

        const textCX = codeX + codeW/2;
        const textCY = labelY + codeH/2 + 1;

        ctx.lineWidth = 4;
        ctx.strokeStyle = PALETTE.white;
        ctx.strokeText(displayCode, textCX, textCY);

        ctx.fillStyle = PALETTE.primary;
        ctx.fillText(displayCode, textCX, textCY);
      } else {
        const lineY = labelY + codeH / 2;
        const lineX1 = codeX + 20;
        const lineX2 = codeX + codeW - 20;

        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = PALETTE.white;
        ctx.beginPath();
        ctx.moveTo(lineX1, lineY);
        ctx.lineTo(lineX2, lineY);
        ctx.stroke();

        ctx.lineWidth = 3;
        ctx.strokeStyle = PALETTE.primary;
        ctx.beginPath();
        ctx.moveTo(lineX1, lineY);
        ctx.lineTo(lineX2, lineY);
        ctx.stroke();
      }

      // ===== НАЗВАНИЕ =====
      const nameY = labelY + codeRowHeight + labelGap;
      const itemName = (lang === 'en' && item.name_en) ? item.name_en : item.name;

      function isDefaultNameCheck(item) {
        const checkName = (lang === 'en') ? (item.name_en || item.name || '') : (item.name || '');
        if (!checkName || !checkName.trim()) return true;
        const patterns = [
          /^Фигурка\s+\d+$/i, /^Figure\s+\d+$/i,
          /^Доп\s+\d+$/i, /^Extra\s+\d+$/i,
          /^Вариант\s+\d+$/i, /^Variant\s+\d+$/i,
          /^Вкладыш\s+\d+$/i, /^Insert\s+\d+$/i,
          /^Прочее\s+\d+$/i, /^Other\s+\d+$/i
        ];
        return patterns.some(p => p.test(checkName.trim()));
      }
      const isDefault = isDefaultNameCheck(item);

      const nameX = x;
      const nameW = itemSize;
      const nameH = nameRowHeight;

      ctx.save();
      ctx.fillStyle = PALETTE.nameBorder;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(nameX, nameY + 2, nameW, nameH, 10);
      else ctx.rect(nameX, nameY + 2, nameW, nameH);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = PALETTE.nameBg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(nameX, nameY, nameW, nameH, 10);
      else ctx.rect(nameX, nameY, nameW, nameH);
      ctx.fill();

      ctx.strokeStyle = PALETTE.nameBorder;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(nameX, nameY, nameW, nameH, 10);
      else ctx.rect(nameX, nameY, nameW, nameH);
      ctx.stroke();

      if (!isDefault && itemName) {
        ctx.font = 'bold 15px Inter, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const maxW = nameW - 16;
        const words = itemName.split(' ');
        const lines = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? cur + ' ' + w : w;
          if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
          else cur = test;
        }
        if (cur) lines.push(cur);

        const dispLines = lines.slice(0, 2);
        const lh = 17;
        const totalTextH = dispLines.length * lh;
        const startY = nameY + (nameH - totalTextH) / 2 + lh / 2;

        dispLines.forEach((line, k) => {
          const ly = startY + k * lh;

          ctx.lineWidth = 3;
          ctx.strokeStyle = PALETTE.white;
          ctx.strokeText(line, nameX + nameW / 2, ly);

          ctx.fillStyle = PALETTE.nameText;
          ctx.fillText(line, nameX + nameW / 2, ly);
        });
      } else {
        const lineY = nameY + nameH / 2;
        const lineX1 = nameX + 20;
        const lineX2 = nameX + nameW - 20;

        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = PALETTE.white;
        ctx.beginPath();
        ctx.moveTo(lineX1, lineY);
        ctx.lineTo(lineX2, lineY);
        ctx.stroke();

        ctx.lineWidth = 3;
        ctx.strokeStyle = PALETTE.nameText;
        ctx.beginPath();
        ctx.moveTo(lineX1, lineY);
        ctx.lineTo(lineX2, lineY);
        ctx.stroke();
      }

      // ===== КОНЕЦ ПРОЗРАЧНОСТИ =====
      ctx.restore();
    }

    // ============================================================
    // РИСУЕМ РАЗДЕЛ 1: МОЙ ПОИСК
    // ============================================================
    let currentY = padding + headerHeight;
    currentY = drawSectionHeader(
      lang === 'ru' ? 'МОЙ ПОИСК' : 'WANTED LIST',
      userName,
      currentY,
      PALETTE.darkMain,
      PALETTE.darkLight
    );

    const order = ['figure', 'extra', 'variant'];
    const mainLabels = {
      figure:  { ru: '📦 ФИГУРКИ',  en: '📦 FIGURES'  },
      extra:   { ru: '🎁 ДОПЫ',     en: '🎁 EXTRAS'   },
      variant: { ru: '🎲 ВАРИАНТЫ', en: '🎲 VARIANTS' }
    };

    for (const k of order) {
      if (mainGroups[k].length === 0) continue;

      let gridY = currentY;
      let col = 0;
      for (let i = 0; i < mainGroups[k].length; i++) {
        const item = mainGroups[k][i];
        const x = padding + col * (itemSize + itemGap);
        drawCell(x, gridY, item, i + 1, false);

        col++;
        if (col >= itemsPerRow) {
          col = 0;
          gridY += cellHeight + itemGap;
        }
      }
      if (col !== 0) gridY += cellHeight;
      currentY = gridY + 20;
    }

    // ============================================================
    // РАЗДЕЛИТЕЛЬ + РАЗДЕЛ 2: НА ОБМЕН
    // ============================================================
    if (hasTradeSection) {
      currentY += 10;

      // Пунктир
      ctx.strokeStyle = PALETTE.tradeMain;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(padding, currentY);
      ctx.lineTo(totalWidth - padding, currentY);
      ctx.stroke();
      ctx.setLineDash([]);

      currentY += 30;

      currentY = drawSectionHeader(
        lang === 'ru' ? '🔄 НА ОБМЕН' : '🔄 FOR TRADE',
        '',
        currentY,
        PALETTE.tradeMain,
        PALETTE.tradeLight
      );

      for (const k of order) {
        if (tradeGroups[k].length === 0) continue;

        let gridY = currentY;
        let col = 0;
        for (let i = 0; i < tradeGroups[k].length; i++) {
          const item = tradeGroups[k][i];
          const x = padding + col * (itemSize + itemGap);
          drawCell(x, gridY, item, i + 1, true);  // forceOpaque

          col++;
          if (col >= itemsPerRow) {
            col = 0;
            gridY += cellHeight + itemGap;
          }
        }
        if (col !== 0) gridY += cellHeight;
        currentY = gridY + 20;
      }
    }

    // ===== ФУТЕР =====
    const footerY = totalHeight - footerHeight;

    ctx.strokeStyle = PALETTE.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding, footerY);
    ctx.lineTo(totalWidth - padding, footerY);
    ctx.stroke();

    ctx.font = 'bold 18px Inter, system-ui';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      lang === 'ru' ? 'Скачано с manspo.github.io' : 'Downloaded from manspo.github.io',
      padding, footerY + footerHeight / 2
    );

    // ===== ЭКСПОРТ =====
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const safeName = seriesName.replace(/[^a-zа-яё0-9]/gi, '_');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `wanted_${safeName}_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    hideLoadingToast();
    showSuccess(lang === 'ru' ? '✅ Список поиска скачан' : '✅ Wanted list downloaded');
  } catch (error) {
    console.error('Ошибка генерации списка поиска:', error);
    hideLoadingToast();
    showError(lang === 'ru' ? 'Не удалось создать список' : 'Failed to create list');
  }
}

// ===== СВЯЗКА ФИГУРКА ↔ ВКЛАДЫШ (Кнопки вверх/вниз) =====
window.lightboxSwipeUp = function() {
  if (window.seriesLinkedIndexes && window.seriesLinkedIndexes[currentLightboxIndex] !== undefined) {
    openLightbox(window.seriesLinkedIndexes[currentLightboxIndex], lightboxImages, lightboxTitles);
  }
};

window.lightboxSwipeDown = function() {
  if (window.seriesLinkedIndexes && window.seriesLinkedIndexes[currentLightboxIndex] !== undefined) {
    openLightbox(window.seriesLinkedIndexes[currentLightboxIndex], lightboxImages, lightboxTitles);
  }
};

// ============================================================
// ГЛОБАЛЬНЫЙ ОБРАБОТЧИК КНОПОК «МОЙ ПОИСК»
// Работает через делегирование — сработает всегда
// ============================================================
document.addEventListener('click', function(e) {
  const btn = e.target.closest('.wanted-btn');
  if (!btn) return;
  if (!btn.closest('.wanted-modal')) return;

  e.preventDefault();
  e.stopPropagation();

  const itemId = btn.dataset.item;
  const status = btn.dataset.status;
  const codeSuffix = btn.dataset.code; // 'code1' или 'code2'
  
  if (!itemId || !status || !codeSuffix) return;

  const modal = btn.closest('.wanted-modal');
  const storageKey = modal.dataset.storageKey;
  if (!storageKey) return;

  let statuses = {};
  try {
    statuses = JSON.parse(localStorage.getItem(storageKey) || '{}');
  } catch (err) { statuses = {}; }

  // Инициализация структуры
  if (!statuses[itemId]) statuses[itemId] = {};
  if (!statuses[itemId][codeSuffix]) statuses[itemId][codeSuffix] = {};

  const currentStatus = statuses[itemId][codeSuffix];

  // Логика переключения статусов
  if (currentStatus[status]) {
    delete currentStatus[status];
  } else {
    currentStatus[status] = true;
    if (status === 'need') {
      delete currentStatus['trade']; // Нельзя одновременно "Ищу" и "На обмен"
    }
    if (status === 'trade') {
      delete currentStatus['need'];
    }
  }

  // Обновляем визуально кнопки ТОЛЬКО для этого кода
  const parentRow = btn.closest('.wanted-code-row');
  if (parentRow) {
    parentRow.querySelectorAll('.wanted-btn').forEach(b => {
      const s = b.dataset.status;
      b.classList.toggle('active', !!currentStatus[s]);
    });
  }

  localStorage.setItem(storageKey, JSON.stringify(statuses));
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runInit);
} else {
  runInit();
}