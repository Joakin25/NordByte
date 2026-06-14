const express = require('express');
const router = express.Router();
const { getNews } = require('../services/newsService');

// GET /api/news?category=todos&page=1
router.get('/', async (req, res) => {
  try {
    const { category = 'todos', page = 1 } = req.query;
    const data = await getNews({ category, page: parseInt(page) });
    res.json({ ok: true, ...data });
  } catch (err) {
    console.error('News route error:', err);
    res.status(500).json({ ok: false, error: 'Erro ao buscar notícias.' });
  }
});

module.exports = router;
