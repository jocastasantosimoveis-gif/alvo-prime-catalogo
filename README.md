# Alvo Prime — Vitrine de Imóveis

Projeto Next.js da vitrine de imóveis para corretores parceiros da Alvo Prime.

## Estrutura

O projeto Next.js está dentro da pasta `src/`. Na Vercel, configure **Root Directory** como `src` ao importar este repositório.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Variáveis de ambiente necessárias

Configure na Vercel (não coloque tokens neste repositório):

- `NOTION_API_TOKEN`
- `NOTION_DATA_SOURCE_ID`

O endpoint `/api/products` consulta o Notion em tempo real e retorna apenas imóveis com status `Disponível`.
