const Anthropic = require('@anthropic-ai/sdk');
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 3600 }); // cache de 1h por notícia
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function verifyFact(title, description, url) {
  const cacheKey = `verify_${Buffer.from(url || title).toString('base64').slice(0, 40)}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'sua_chave_anthropic_aqui') {
    return {
      verdict: 'sem_chave',
      label: 'IA não configurada',
      explanation: 'Configure sua chave da Anthropic no arquivo .env para ativar a verificação.',
      confidence: 0,
      searchedWeb: false,
    };
  }

  const prompt = `Você é um verificador de fatos especializado em tecnologia. Analise a notícia abaixo e determine se ela é verdadeira, incerta ou falsa.

TÍTULO: ${title}
DESCRIÇÃO: ${description || '(sem descrição)'}
URL FONTE: ${url || '(sem url)'}

Pesquise na web para verificar esta informação e responda APENAS em JSON válido com esta estrutura:
{
  "verdict": "verdadeiro" | "incerto" | "falso",
  "confidence": número de 0 a 100,
  "explanation": "explicação em português em 2-3 frases",
  "sources": ["url1", "url2"] 
}

Critérios:
- "verdadeiro": notícia confirmada por múltiplas fontes confiáveis
- "incerto": informação não confirmada, especulativa ou de fonte única
- "falso": notícia contradita por evidências ou fontes confiáveis

Responda SOMENTE com o JSON, sem texto adicional.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{ role: 'user', content: prompt }],
    });

    // Extrai o texto da resposta (pode vir após tool_use)
    const textBlocks = response.content.filter(b => b.type === 'text');
    const rawText = textBlocks.map(b => b.text).join('');

    let parsed;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      parsed = {
        verdict: 'incerto',
        confidence: 50,
        explanation: 'Não foi possível processar a verificação desta notícia.',
        sources: [],
      };
    }

    const verdictMap = {
      verdadeiro: { label: 'Verificado', icon: '✓', color: 'verified' },
      incerto: { label: 'Incerto', icon: '?', color: 'uncertain' },
      falso: { label: 'Questionável', icon: '✗', color: 'false' },
    };

    const meta = verdictMap[parsed.verdict] || verdictMap['incerto'];

    const result = {
      verdict: parsed.verdict || 'incerto',
      label: meta.label,
      icon: meta.icon,
      color: meta.color,
      confidence: Math.min(100, Math.max(0, parsed.confidence || 50)),
      explanation: parsed.explanation || '',
      sources: parsed.sources || [],
      searchedWeb: true,
    };

    cache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.error('Verify error:', err.message);
    return {
      verdict: 'erro',
      label: 'Erro na verificação',
      icon: '!',
      color: 'uncertain',
      confidence: 0,
      explanation: 'Ocorreu um erro ao verificar esta notícia. Tente novamente.',
      sources: [],
      searchedWeb: false,
    };
  }
}

module.exports = { verifyFact };
