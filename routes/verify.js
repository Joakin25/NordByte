const express = require('express');
const router = express.Router();
const { verifyFact } = require('../services/verifyService');

// POST /api/verify
// Body: { title, description, url }
router.post('/', async (req, res) => {
  try {
    const { title, description, url } = req.body;

    if (!title) {
      return res.status(400).json({ ok: false, error: 'Campo "title" é obrigatório.' });
    }

    const result = await verifyFact(title, description, url);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('Verify route error:', err);
    res.status(500).json({ ok: false, error: 'Erro ao verificar notícia.' });
  }
});

module.exports = router;
