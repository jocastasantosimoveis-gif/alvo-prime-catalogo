'use client';
import { useEffect, useState } from 'react';

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/products')
      .then(async r => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.detail || d.error || 'Falha ao carregar');
        setItems(d.results || []);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const wa = (n, p) => 'https://wa.me/' + n + '?text=' + encodeURIComponent('Olá! Tenho interesse no imóvel ' + p.id + ' - ' + p.name + '. Poderia me passar mais informações?');

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: '34px 20px' }}>
      <header style={{ borderBottom: '1px solid #ded6cc', paddingBottom: 24, marginBottom: 26 }}>
        <div style={{ color: '#b65c35', fontWeight: 700, letterSpacing: 3, fontSize: 13 }}>ALVO PRIME</div>
        <h1 style={{ fontSize: 'clamp(30px,5vw,46px)', margin: '12px 0 8px' }}>Carteira de imóveis</h1>
        <p style={{ color: '#716a63', margin: 0 }}>Oportunidades disponíveis para corretores parceiros.</p>
      </header>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 22, flexWrap: 'wrap' }}>
        <span style={{ background: '#eee6dc', padding: '9px 14px', borderRadius: 30, fontSize: 13 }}>Atualizado diretamente pelo Notion</span>
        <span style={{ fontSize: 13, color: '#766e65' }}>{loading ? 'Consultando carteira...' : items.length + ' imóveis disponíveis'}</span>
      </div>

      {loading ? <p>Carregando imóveis...</p> : error ? (
        <section style={{ background: '#fff', padding: 24, borderRadius: 14 }}>
          <h2>Não foi possível carregar a carteira</h2><p>{error}</p>
        </section>
      ) : items.length === 0 ? <p>Nenhum imóvel disponível no momento.</p> : (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 20 }}>
          {items.map(p => (
            <article key={p.id} style={{ background: '#fff', border: '1px solid #e9e1d7', borderRadius: 14, overflow: 'hidden' }}>
              {p.image ? <img src={p.image} alt={'Imagem de ' + p.name} style={{ width: '100%', height: 190, objectFit: 'cover' }} /> :
                <div style={{ height: 190, display: 'grid', placeItems: 'center', background: '#eee6dc', color: '#8a796b' }}>Alvo Prime</div>}
              <div style={{ padding: 18 }}>
                <div style={{ fontSize: 11, color: '#8b8177', letterSpacing: 1, marginBottom: 8 }}>{p.id} {p.category ? '• ' + p.category : ''}</div>
                <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>{p.name}</h2>
                <div style={{ fontSize: 13, color: '#746b62', lineHeight: 1.5 }}>{p.location}{p.area ? ' • ' + p.area : ''}</div>
                <strong style={{ display: 'block', fontSize: 22, color: '#a65332', marginTop: 12 }}>{p.price}</strong>
                {p.description && <p style={{ fontSize: 14, lineHeight: 1.55, color: '#514b45' }}>{p.description}</p>}
                <div style={{ display: 'grid', gap: 9, marginTop: 18 }}>
                  <a href={wa('5548999826095', p)} target="_blank" rel="noreferrer" style={{ background: '#a65332', color: '#fff', padding: 12, textAlign: 'center', borderRadius: 8, textDecoration: 'none' }}>WhatsApp Jocasta</a>
                  <a href={wa('5547997082022', p)} target="_blank" rel="noreferrer" style={{ background: '#282522', color: '#fff', padding: 12, textAlign: 'center', borderRadius: 8, textDecoration: 'none' }}>WhatsApp Kevillen</a>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
      <footer style={{ marginTop: 46, paddingTop: 18, borderTop: '1px solid #ded6cc', fontSize: 12, color: '#8b8177' }}>Alvo Prime • Atendimento a corretores parceiros</footer>
    </main>
  );
}
