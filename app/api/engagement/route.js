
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

async function notionGet(path, headers) {
  const response = await fetch(`${API}${path}`, {
    headers,
    cache: 'no-store'
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Falha ao consultar o Notion.');
  }

  return data;
}

export async function POST(request) {
  const token = process.env.NOTION_API_TOKEN;
  const engagementSource = process.env.NOTION_ENGAGEMENT_DATA_SOURCE_ID;

  if (!token || !engagementSource) {
    return Response.json(
      { error: 'Registro de interações não configurado.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();

    const brokerId = String(body.brokerId || '').trim();
    const propertyId = String(body.propertyId || '').trim();
    const propertyCode = String(body.propertyCode || '').trim();
    const propertyName = String(body.propertyName || '').trim();
    const interaction = String(body.interaction || '').trim();

    if (
      !brokerId ||
      !propertyId ||
      !propertyCode ||
      !['WhatsApp Jocasta', 'WhatsApp Kevillen'].includes(interaction)
    ) {
      return Response.json(
        { error: 'Dados da interação incompletos ou inválidos.' },
        { status: 400 }
      );
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      'Notion-Version': VERSION,
      'Content-Type': 'application/json'
    };

    // Confirma que o corretor está cadastrado e aceitou a privacidade.
    const broker = await notionGet(`/pages/${brokerId}`, headers);
    const brokerProperties = broker.properties || {};

    if (
      brokerProperties['Aceite de Privacidade']?.checkbox !== true ||
      brokerProperties.Status?.select?.name !== 'Ativo'
    ) {
      return Response.json(
        { error: 'Cadastro de corretor não está ativo ou não possui aceite.' },
        { status: 403 }
      );
    }

    const brokerName =
      brokerProperties.Corretor?.title?.map(item => item.plain_text).join('') || '';

    const brokerPhone =
      brokerProperties.WhatsApp?.phone_number || '';

    if (!brokerName || !brokerPhone) {
      return Response.json(
        { error: 'Cadastro do corretor incompleto.' },
        { status: 400 }
      );
    }

    // Confirma que o imóvel ainda está disponível.
    const property = await notionGet(`/pages/${propertyId}`, headers);
    const propertyStatus = property.properties?.Status?.status?.name;

    if (propertyStatus !== 'Disponível') {
      return Response.json(
        { error: 'Este imóvel não está mais disponível.' },
        { status: 409 }
      );
    }

    const title = `${propertyCode} • ${interaction} • ${brokerName}`.slice(0, 200);

    const properties = {
      'Registro': {
        title: [{ text: { content: title } }]
      },
      'Corretor': richText(brokerName),
      'WhatsApp do Corretor': {
        phone_number: brokerPhone
      },
      'Imóvel': {
        relation: [{ id: propertyId }]
      },
      'Código do Imóvel': richText(propertyCode),
      'Tipo de Interação': {
        select: { name: interaction }
      },
      'Data da Interação': {
        date: { start: new Date().toISOString() }
      },
      'Etapa Comercial': {
        status: { name: 'Novo' }
      },
      'Origem': {
        select: { name: 'Site Alvo Prime' }
      },
      'Cadastro do Corretor': {
        relation: [{ id: brokerId }]
      }
    };

    const response = await fetch(`${API}/pages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        parent: { data_source_id: engagementSource },
        properties
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Falha ao registrar a interação.');
    }

    return Response.json({
      success: true,
      message: 'Interação registrada.'
    });
  } catch (error) {
    return Response.json(
      {
        error: 'Não foi possível registrar a interação.',
        detail: error.message
      },
      { status: 500 }
    );
  }
}
