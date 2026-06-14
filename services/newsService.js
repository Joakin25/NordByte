const fetch = require('node-fetch');
const Parser = require('rss-parser');
const NodeCache = require('node-cache');

const parser = new Parser();
const cache = new NodeCache({ stdTTL: 1800 }); // cache de 30 min

// RSS feeds públicos de tecnologia
const RSS_FEEDS = [
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', category: 'tecnologia' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', category: 'tecnologia' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/', category: 'tecnologia' },
  { name: 'Engadget', url: 'https://www.engadget.com/rss.xml', category: 'gadgets' },
  { name: 'IGN', url: 'https://feeds.feedburner.com/ign/games-articles', category: 'jogos' },
  { name: 'Kotaku', url: 'https://kotaku.com/rss', category: 'jogos' },
  { name: 'Hacker News', url: 'https://hnrss.org/frontpage', category: 'tecnologia' },
  { name: '9to5Google', url: 'https://9to5google.com/feed/', category: 'sistemas' },
  { name: 'MacRumors', url: 'https://feeds.macrumors.com/MacRumors-All', category: 'sistemas' },
];

// Mapeamento de categorias para filtrar
const CATEGORY_MAP = {
  todos: null,
  tecnologia: ['tecnologia'],
  jogos: ['jogos'],
  sistemas: ['sistemas'],
  gadgets: ['gadgets'],
  ia: ['tecnologia'], // IA vem de feeds de tecnologia com filtro de keywords
};

const AI_KEYWORDS = ['artificial intelligence', 'ai ', 'machine learning', 'chatgpt', 'gpt', 'llm', 'openai', 'gemini', 'claude'];

async function fetchFromNewsAPI(category = 'technology', page = 1) {
  const key = process.env.NEWS_API_KEY;
  if (!key || key === 'sua_chave_newsapi_aqui') return [];

  const queries = {
    todos: 'technology',
    tecnologia: 'technology',
    jogos: 'gaming video games',
    sistemas: 'operating system software',
    gadgets: 'gadgets hardware devices',
    ia: 'artificial intelligence AI machine learning',
  };

  const q = queries[category] || 'technology';
  const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&sortBy=publishedAt&pageSize=20&page=${page}&apiKey=${key}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'ok') return [];

    return data.articles.map(a => ({
      title: a.title,
      description: a.description || '',
      url: a.url,
      image: a.urlToImage || null,
      source: a.source?.name || 'NewsAPI',
      publishedAt: a.publishedAt,
      category: category,
    }));
  } catch (e) {
    console.error('NewsAPI error:', e.message);
    return [];
  }
}

async function fetchFromRSS(categoryFilter = null) {
  const feeds = categoryFilter
    ? RSS_FEEDS.filter(f => !CATEGORY_MAP[categoryFilter] || CATEGORY_MAP[categoryFilter].includes(f.category))
    : RSS_FEEDS;

  const results = [];

  await Promise.allSettled(
    feeds.map(async (feed) => {
      try {
        const parsed = await Promise.race([
          parser.parseURL(feed.url),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
        ]);

        const items = (parsed.items || []).slice(0, 8).map(item => ({
          title: item.title || '',
          description: item.contentSnippet || item.summary || '',
          url: item.link || '',
          image: item.enclosure?.url || null,
          source: feed.name,
          publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
          category: feed.category,
        }));

        results.push(...items);
      } catch (e) {
        console.warn(`Feed ${feed.name} falhou:`, e.message);
      }
    })
  );

  return results;
}

function filterByCategory(articles, category) {
  if (!category || category === 'todos') return articles;

  if (category === 'ia') {
    return articles.filter(a => {
      const text = (a.title + ' ' + a.description).toLowerCase();
      return AI_KEYWORDS.some(k => text.includes(k));
    });
  }

  return articles.filter(a => a.category === category);
}

async function getNews({ category = 'todos', page = 1 } = {}) {
  const cacheKey = `news_${category}_${page}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  // Tenta NewsAPI primeiro, usa RSS como fallback
  let articles = await fetchFromNewsAPI(category, page);

  if (articles.length < 5) {
    const rssArticles = await fetchFromRSS(category);
    articles = [...articles, ...rssArticles];
  }

  // Filtra por categoria se necessário
  articles = filterByCategory(articles, category);

  // Remove duplicatas por URL
  const seen = new Set();
  articles = articles.filter(a => {
    if (!a.url || seen.has(a.url)) return false;
    seen.add(a.url);
    return true;
  });

  // Ordena por data
  articles.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  const result = {
    articles: articles.slice(0, 30),
    total: articles.length,
    category,
    page,
    source: articles.length > 0 ? 'mixed' : 'empty',
  };

  cache.set(cacheKey, result);
  return result;
}

module.exports = { getNews };
