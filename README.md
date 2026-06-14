# NordByte 🚀

Blog de tecnologia com verificação de fatos por IA.

---

## Funcionalidades

- 📰 Notícias de tecnologia em tempo real (NewsAPI + RSS feeds)
- 🤖 Verificação de fatos com IA (Claude + pesquisa na web)
- 🎨 Tema dark / light com escolha na entrada
- 📱 Totalmente responsivo
- ⚡ Cache inteligente (30 min para notícias, 1h para verificações)
- 🔍 Categorias: Tech, IA, Jogos, Sistemas, Gadgets

---

## Instalação

### 1. Pré-requisitos
- Node.js 18+
- npm

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar chaves de API

Copie o arquivo de exemplo e preencha:

```bash
cp .env.example .env
```

Edite o `.env`:

```
NEWS_API_KEY=sua_chave_aqui       # https://newsapi.org/register (gratuito)
ANTHROPIC_API_KEY=sua_chave_aqui  # https://console.anthropic.com
PORT=3000
```

> **Obs:** O site funciona **sem** a NewsAPI usando RSS feeds gratuitos.
> A verificação de IA requer a chave da Anthropic.

### 4. Iniciar

```bash
npm start
```

Acesse: http://localhost:3000

Para desenvolvimento (auto-reload):
```bash
npm run dev
```

---

## Estrutura do Projeto

```
nordbyte/
├── server.js              # Servidor Express
├── package.json
├── .env.example           # Modelo de configuração
├── routes/
│   ├── news.js            # GET /api/news
│   └── verify.js          # POST /api/verify
├── services/
│   ├── newsService.js     # NewsAPI + RSS feeds
│   └── verifyService.js   # Verificação com Claude
└── public/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

---

## API

### `GET /api/news`
Busca notícias.

Parâmetros:
- `category`: `todos` | `tecnologia` | `ia` | `jogos` | `sistemas` | `gadgets`
- `page`: número da página (padrão: 1)

### `POST /api/verify`
Verifica um fato com IA.

Body JSON:
```json
{
  "title": "Título da notícia",
  "description": "Descrição opcional",
  "url": "https://..."
}
```

Resposta:
```json
{
  "ok": true,
  "verdict": "verdadeiro",
  "label": "Verificado",
  "icon": "✓",
  "color": "verified",
  "confidence": 87,
  "explanation": "A notícia foi confirmada por múltiplas fontes...",
  "searchedWeb": true
}
```

---

## Deploy

O NordByte é um app Node.js padrão. Para colocar no ar, você pode usar qualquer servidor ou VPS com Node.js instalado. Execute `npm install` e `npm start`.

---

## Fontes de notícias (RSS)

- The Verge
- Ars Technica
- TechCrunch
- Engadget
- IGN
- Kotaku
- Hacker News
- 9to5Google
- MacRumors
