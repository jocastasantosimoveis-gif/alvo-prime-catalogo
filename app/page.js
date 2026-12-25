
'use client';

import { useEffect, useState } from 'react';

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [pending, setPending] = useState(null);
  const [broker, setBroker] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    whatsapp: '',
    email: '',
    cityRegion: '',
    creci: '',
    agency: '',
    consent: false
  });

  useEffect(() => {
    fetch('/api/products')
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || data.error || 'Falha ao carregar');
        const products = data.results || [];

setItems(
  products.sort((a, b) => Number(b.featured) - Number(a.featured))
);
      })
      .catch(error => setError(error.message))
      .finally(() => setLoading(false));

    try {
      const saved = localStorage.getItem('alvo_prime_broker');
      if (saved) setBroker(JSON.parse(saved));
    } catch {
      localStorage.removeItem('alvo_prime_broker');
    }
  }, []);

  const whatsappUrl = (number, property) =>
    'https://wa.me/' + number + '?text=' +
    encodeURIComponent(
      'Olá! Tenho interesse no imóvel ' +
      property.id + ' - ' + property.name +
      '. Poderia me passar mais informações?'
    );


async function registerEngagement(brokerData, property, interaction) {
  try {
    const response = await fetch('/api/engagement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brokerId: brokerData.id,
        propertyId: property.pageId,
        propertyCode: property.id,
        propertyName: property.name,
        interaction
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || data.error || 'Falha ao registrar interesse');
    }
  } catch (error) {
    console.error('Erro ao registrar interação:', error);
    alert('Não conseguimos registrar seu interesse no Notion. Você ainda poderá falar com a equipe pelo WhatsApp.');
  } finally {
    const number = interaction === 'WhatsApp Jocasta'
      ? '5548999826095'
      : '5547997082022';

    window.location.href = whatsappUrl(number, property);
  }
}

function contact(property, interaction) {
  if (broker?.id) {
    registerEngagement(broker, property, interaction);
    return;
  }

  setPending({ property, interaction });
  setShowForm(true);
}

async function submitRegistration(event) {
  event.preventDefault();

  if (saving || !pending) return;

  setSaving(true);

  const selectedProperty = pending.property;
  const selectedInteraction = pending.interaction;

  try {
    const response = await fetch('/api/brokers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || data.error || 'Não foi possível realizar o cadastro.');
    }

    localStorage.setItem('alvo_prime_broker', JSON.stringify(data.broker));

    setBroker(data.broker);
    setShowForm(false);
    setPending(null);

    setForm({
      name: '',
      whatsapp: '',
      email: '',
      cityRegion: '',
      creci: '',
      agency: '',
      consent: false
    });

    await registerEngagement(
      data.broker,
      selectedProperty,
      selectedInteraction
    );

  } catch (error) {
    alert(error.message);
  } finally {
    setSaving(false);
  }
}


  const fieldStyle = {
    width: '100%',
    padding: 12,
    border: '1px solid #d9d0c5',
    borderRadius: 8,
    fontSize: 14,
    boxSizing: 'border-box',
    background: '#fff'
  };

  return (
    <main style={{
      maxWidth: 1180,
      margin: '0 auto',
      padding: '34px 20px',
      color: '#282522'
    }}>
      <header style={{
        borderBottom: '1px solid #ded6cc',
        paddingBottom: 24,
        marginBottom: 26
      }}>
        <div style={{
          color: '#b65c35',
          fontWeight: 700,
          letterSpacing: 3,
          fontSize: 13
        }}>
          ALVO PRIME
        </div>

        <h1 style={{
          fontSize: 'clamp(30px,5vw,46px)',
          margin: '12px 0 8px'
        }}>
          Carteira de imóveis
        </h1>

        <p style={{ color: '#716a63', margin: 0 }}>
          Oportunidades disponíveis para corretores parceiros.
        </p>
      </header>

      <div style={{
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        marginBottom: 22,
        flexWrap: 'wrap'
      }}>
        <span style={{
          background: '#eee6dc',
          padding: '9px 14px',
          borderRadius: 30,
          fontSize: 13
        }}>
          Atualizado diretamente pelo Notion
        </span>

        <span style={{ fontSize: 13, color: '#766e65' }}>
          {loading ? 'Consultando carteira...' : items.length + ' imóveis disponíveis'}
        </span>
      </div>

      {loading ? (
        <p>Carregando imóveis...</p>
      ) : error ? (
        <section style={{ background: '#fff', padding: 24, borderRadius: 14 }}>
          <h2>Não foi possível carregar a carteira</h2>
          <p>{error}</p>
        </section>
      ) : items.length === 0 ? (
        <p>Nenhum imóvel disponível no momento.</p>
      ) : (
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))',
          gap: 20
        }}>
          {items.map(property => (
         <article key={property.id} style={{
  background: property.featured ? '#fffaf5' : '#fff',
  border: property.featured
    ? '2px solid #b65c35'
    : '1px solid #e9e1d7',
  borderRadius: 14,
  overflow: 'hidden',
  boxShadow: property.featured
    ? '0 5px 18px rgba(166,83,50,0.16)'
    : 'none'
}}>
              {property.image ? (
                <img
                  src={property.image}
                  alt={'Imagem do empreendimento ' + property.name}
                  style={{
                    width: '100%',
                    height: 190,
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{
                  height: 190,
                  display: 'grid',
                  placeItems: 'center',
                  background: '#eee6dc',
                  color: '#8a796b'
                }}>
                  Alvo Prime
                </div>
              )}

              <div style={{ padding: 18 }}>
                <div style={{
                  fontSize: 11,
                  color: '#8b8177',
                  letterSpacing: 1,
                  marginBottom: 8
                }}>
                  {property.id}
                  {property.category ? ' • ' + property.category : ''}
                </div>
{property.featured && (
  <div style={{
    display: 'inline-block',
    background: '#a65332',
    color: '#fff',
    padding: '6px 11px',
    borderRadius: 5,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1,
    marginBottom: 10
  }}>
    ★ DESTAQUE ALVO PRIME
  </div>
)}

<h2 style={{ fontSize: 20, margin: '0 0 8px' }}>
  {property.name}
</h2>
        

                <div style={{
                  fontSize: 13,
                  color: '#746b62',
                  lineHeight: 1.5
                }}>
                  {property.location}
                  {property.area ? ' • ' + property.area : ''}
                </div>

                <strong style={{
                  display: 'block',
                  fontSize: 22,
                  color: '#a65332',
                  marginTop: 12
                }}>
                  
{property.price && (
  <div style={{ marginTop: 14 }}>
    <div style={{
      fontSize: 11,
      color: '#8b8177',
      marginBottom: 4
    }}>
      VALOR DE VENDA
    </div>

    <strong style={{
      display: 'block',
      fontSize: 24,
      color: '#a65332',
      marginBottom: 6
    }}>
      {property.price}
    </strong>
  </div>
)}

{property.tablePrice &&
  String(property.tablePrice) !== String(property.price) && (
    <div style={{
      fontSize: 13,
      color: '#8b8177',
      marginBottom: 16
    }}>
      Valor de tabela: {' '}
      <span style={{ textDecoration: 'line-through' }}>
        {property.tablePrice}
      </span>
    </div>
)}


{(property.descriptionRich?.length > 0 || property.description) && (
  <div style={{
    fontSize: 14,
    lineHeight: 1.9,
    color: '#514b45',
    marginTop: 18,
    marginBottom: 22,
    whiteSpace: 'normal',
    overflowWrap: 'anywhere'
  }}>
    {property.descriptionRich?.length > 0
      ? property.descriptionRich.map((part, index) => (
          <span key={index}>
            {part.text.split('\n').map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 && <><br /><br /></>}
                <span style={{
                  fontWeight: part.bold ? 700 : 'normal',
                  fontStyle: part.italic ? 'italic' : 'normal',
                  textDecoration: [
                    part.strikethrough ? 'line-through' : '',
                    part.underline ? 'underline' : ''
                  ].filter(Boolean).join(' ') || 'none'
                }}>
                  {line}
                </span>
              </span>
            ))}
          </span>
        ))
      : property.description}
  </div>
)}

    {property.descriptionRich?.length > 0
      ? property.descriptionRich.map((part, index) => (
          <span
            key={index}
            style={{
              fontWeight: part.bold ? 700 : 'normal',
              fontStyle: part.italic ? 'italic' : 'normal',
              textDecoration: [
                part.strikethrough ? 'line-through' : '',
                part.underline ? 'underline' : ''
              ].filter(Boolean).join(' ') || 'none',
              fontFamily: part.code ? 'monospace' : 'inherit'
            }}
          >
            {part.text}
          </span>
        ))
      : property.description}
  </div>
)}


                <div style={{
                  display: 'grid',
                  gap: 9,
                  marginTop: 18
                }}>
                  <button
                    onClick={() => contact(property, 'WhatsApp Jocasta')}
                    style={{
                      background: '#a65332',
                      color: '#fff',
                      padding: 13,
                      border: 0,
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 600
                    }}
                  >
                    WhatsApp Jocasta
                  </button>

                  <button
                    onClick={() => contact(property, 'WhatsApp Kevillen')}
                    style={{
                      background: '#282522',
                      color: '#fff',
                      padding: 13,
                      border: 0,
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 600
                    }}
                  >
                    WhatsApp Kevillen
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      <footer style={{
        marginTop: 46,
        paddingTop: 18,
        borderTop: '1px solid #ded6cc',
        fontSize: 12,
        color: '#8b8177'
      }}>
        Alvo Prime • Atendimento a corretores parceiros
      </footer>

      {showForm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.65)',
          zIndex: 1000,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
          overflowY: 'auto'
        }}>
          <section style={{
            background: '#fff',
            borderRadius: 16,
            padding: 24,
            width: '100%',
            maxWidth: 470,
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              color: '#b65c35',
              fontWeight: 700,
              letterSpacing: 2,
              fontSize: 12
            }}>
              ALVO PRIME
            </div>

            <h2 style={{ margin: '10px 0 6px' }}>
              Cadastro de corretor parceiro
            </h2>

            <p style={{
              color: '#716a63',
              fontSize: 14,
              lineHeight: 1.5
            }}>
              Faça seu cadastro gratuito para entrar em contato com nossa equipe sobre os imóveis.
            </p>

            <form onSubmit={submitRegistration} style={{
              display: 'grid',
              gap: 12
            }}>
              <label>
                <span>Nome completo *</span>
                <input
                  style={fieldStyle}
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Seu nome completo"
                />
              </label>

              <label>
                <span>WhatsApp com DDD *</span>
                <input
                  style={fieldStyle}
                  required
                  type="tel"
                  value={form.whatsapp}
                  onChange={e => setForm({ ...form, whatsapp: e.target.value })}
                  placeholder="(47) 99999-9999"
                />
              </label>

              <label>
                <span>E-mail *</span>
                <input
                  style={fieldStyle}
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="seuemail@email.com"
                />
              </label>

              <label>
                <span>Cidade / Região *</span>
                <input
                  style={fieldStyle}
                  required
                  value={form.cityRegion}
                  onChange={e => setForm({ ...form, cityRegion: e.target.value })}
                  placeholder="Sua cidade ou região de atuação"
                />
              </label>

              <label>
                <span>CRECI (opcional)</span>
                <input
                  style={fieldStyle}
                  value={form.creci}
                  onChange={e => setForm({ ...form, creci: e.target.value })}
                  placeholder="Número do CRECI"
                />
              </label>

              <label>
                <span>Imobiliária (opcional)</span>
                <input
                  style={fieldStyle}
                  value={form.agency}
                  onChange={e => setForm({ ...form, agency: e.target.value })}
                  placeholder="Nome da imobiliária"
                />
              </label>

              <label style={{
                display: 'flex',
                gap: 9,
                alignItems: 'flex-start',
                fontSize: 12,
                lineHeight: 1.5,
                color: '#514b45'
              }}>
                <input
                  type="checkbox"
                  required
                  checked={form.consent}
                  onChange={e => setForm({ ...form, consent: e.target.checked })}
                  style={{ marginTop: 3 }}
                />
                <span>
                  Li e concordo com o uso dos meus dados pela Alvo Prime para cadastro,
                  identificação e acompanhamento dos meus contatos comerciais,
                  conforme a LGPD. Posso solicitar acesso, correção ou exclusão
                  dos meus dados pelos canais de atendimento da Alvo Prime. *
                </span>
              </label>

              <button
                type="submit"
                disabled={saving}
                style={{
                  background: '#a65332',
                  color: '#fff',
                  padding: 14,
                  border: 0,
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: saving ? 'wait' : 'pointer'
                }}
              >
                {saving ? 'Salvando cadastro...' : 'Cadastrar e continuar'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setPending(null);
                }}
                style={{
                  background: 'transparent',
                  border: 0,
                  padding: 8,
                  color: '#716a63',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
