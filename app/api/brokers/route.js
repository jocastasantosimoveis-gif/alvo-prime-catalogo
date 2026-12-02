
export const dynamic = 'force-dynamic';

const API = 'https://api.notion.com/v1';
const VERSION = '2025-09-03';

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function richText(value) {
  return {
    rich_text: value
      ? [{ text: { content: String(value).slice(0, 2000) } }]
      : []
  };
}

async function notionRequest(path, options = {}) {
  const token = process.env.NOTION_API_TOKEN;

  return fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': VERSION,
      'Content-Type': 'application/json',
      ...options.headers
    },
    cache: 'no-store'
  });
}

export async function POST(request) {
  const source = process.env.NOTION_BROKERS_DATA_SOURCE_ID;

  if (!process.env.NOTION_API_TOKEN || !source) {
    return Response.json(
      { error: 'Cadastro de corretores não configurado.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();

    const name = String(body.name || '').trim();
    const whatsapp = digits(body.whatsapp);
    const email = String(body.email || '').trim().toLowerCase();
    const cityRegion = String(body.cityRegion || '').trim();
    const creci = String(body.creci || '').trim();
    const agency = String(body.agency || '').trim();
    const consent = body.consent === true;

    if (!name || !whatsapp || !email || !cityRegion || !consent) {
      return Response.json(
        { error: 'Preencha os campos obrigatórios e aceite o aviso de privacidade.' },
        { status: 400 }
      );
    }

    if (whatsapp.length < 10 || whatsapp.length > 13) {
      return Response.json(
        { error: 'Informe um WhatsApp válido com DDD.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: 'Informe um e-mail válido.' },
        { status: 400 }
      );
    }

    // Procura um cadastro existente pelo número de WhatsApp.
    let cursor;
    let existing = null;

    do {
      const queryBody = { page_size: 100 };
      if (cursor) queryBody.start_cursor = cursor;

      const search = await notionRequest(
        `/data_sources/${source}/query`,
        {
          method: 'POST',
          body: JSON.stringify(queryBody)
        }
      );

      const result = await search.json();

      if (!search.ok) {
        throw new Error(result.message || 'Erro ao consultar corretores.');
      }

      existing = (result.results || []).find(page => {
        const savedPhone =
          page.properties?.WhatsApp?.phone_number || '';
        return digits(savedPhone) === whatsapp;
      }) || existing;

      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor && !existing);

    const properties = {
      'Corretor': {
        title: [{ text: { content: name } }]
      },
      'WhatsApp': {
        phone_number: whatsapp
      },
      'E-mail': {
        email
      },
      'Cidade/Região': richText(cityRegion),
      'CRECI': richText(creci),
      'Imobiliária': richText(agency),
      'Data do Cadastro': {
        date: { start: new Date().toISOString() }
      },
      'Status': {
        select: { name: 'Ativo' }
      },
      'Aceite de Privacidade': {
        checkbox: true
      },
      'Origem do Cadastro': {
        select: { name: 'Site Alvo Prime' }
      }
    };

    let response;

    if (existing) {
      response = await notionRequest(`/pages/${existing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ properties })
      });
    } else {
      response = await notionRequest('/pages', {
        method: 'POST',
        body: JSON.stringify({
          parent: { data_source_id: source },
          properties
        })
      });
    }

    const saved = await response.json();

    if (!response.ok) {
      throw new Error(saved.message || 'Não foi possível salvar o cadastro.');
    }

    return Response.json({
      success: true,
      broker: {
        id: saved.id,
        name,
        whatsapp
      }
    });

  } catch (error) {
    return Response.json(
      {
        error: 'Não foi possível concluir o cadastro.',
        detail: error.message
      },
      { status: 502 }
    );
  }
}
