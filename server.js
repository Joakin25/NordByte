require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const newsRouter = require('./routes/news');
const verifyRouter = require('./routes/verify');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rotas da API
app.use('/api/news', newsRouter);
app.use('/api/verify', verifyRouter);

// Rota raiz — serve o frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 NordByte rodando em http://localhost:${PORT}\n`);
});
