
export const dynamic = 'force-dynamic';

const API = 'https://api.notion.com/v1';
const VERSION = '2025-09-03';

function val(p) {
  if (!p) return '';

  if (p.type === 'title' || p.type === 'rich_text') {
    return (p[p.type] || [])
      .map(x => x.plain_text || x.text?.content || '')
      .join('');
  }

  if (p.type === 'select') return p.select?.name || '';
  if (p.type === 'status') return p.status?.name || '';
  if (p.type === 'number') return p.number ?? '';
  if (p.type === 'url') return p.url || '';

  if (p.type === 'files') {
    return (p.files || [])
      .map(f => f.file?.url || f.external?.url || '')
      .filter(Boolean)[0] || '';
  }

  return '';
}

function richTextOf(p) {
  if (!p || !p[p.type]) return [];

  return (p[p.type] || []).map(x => ({
    text: x.plain_text || x.text?.content || '',
    bold: x.annotations?.bold || false,
    italic: x.annotations?.italic || false,
    underline: x.annotations?.underline || false,
    strikethrough: x.annotations?.strikethrough || false,
    code: x.annotations?.code || false
  }));
}

function imageOf(page, p) {
  const c = page.cover;
  const i = page.icon;

  return c?.file?.url ||
    c?.external?.url ||
    i?.file?.url ||
    i?.external?.url ||
    val(p['Material comercial']) ||
    '';
}

export async function GET() {
  const token = process.env.NOTION_API_TOKEN;
  const source = process.env.NOTION_DATA_SOURCE_ID;

  if (!token || !source) {
    return Response.json(
      { error: 'Integração Notion não configurada.' },
      { status: 503 }
    );
  }

  try {
    let cursor;
    const pages = [];

    do {
      const body = {
        page_size: 100,
        filter: {
          property: 'Status',
          status: { equals: 'Disponível' }
        }
      };

      if (cursor) body.start_cursor = cursor;

      const res = await fetch(`${API}/data_sources/${source}/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': VERSION,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        cache: 'no-store'
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Falha ao consultar Notion');
      }

      pages.push(...(data.results || []));
      cursor = data.has_more ? data.next_cursor : null;

    } while (cursor);

    const featuredIds = ['AP-3EA8', 'AP-9677', 'AP-4631'];

    const results = pages.map(page => {
      const p = page.properties || {};

      let name = val(p['Nome do Produto']);
      name = name.split(/\s+[-–|]\s+/)[0].trim();

      const id = 'AP-' + page.id.replace(/-/g, '').slice(-4).toUpperCase();

      const description = val(p['Descrição Curta']);
      const descriptionRich = richTextOf(p['Descrição Curta']);

      return {
        id,
        pageId: page.id,
        name,
        category: val(p.Categoria),
        location: val(p.Localização),
        area: val(p['Área']),

        // Prioriza o valor de venda e usa o valor de tabela como alternativa.
        price: val(p['VALOR VENDA']) || val(p['Valor de Tabela']),
        tablePrice: val(p['Valor de Tabela']),

        // Texto simples para compatibilidade com a página atual.
        description,

        // Texto formatado para exibir os trechos riscados no site.
        descriptionRich,

        // Identifica os imóveis que terão apresentação diferenciada.
        featured: featuredIds.includes(id),

        image: imageOf(page, p)
      };
    }).filter(p => p.name);

    return Response.json(
      { results, count: results.length, source: 'notion' },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS'
        }
      }
    );

  } catch (e) {
    return Response.json(
      {
        error: 'Não foi possível atualizar a carteira pelo Notion.',
        detail: e.message
      },
      {
        status: 502,
        headers: { 'Access-Control-Allow-Origin': '*' }
      }
    );
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
