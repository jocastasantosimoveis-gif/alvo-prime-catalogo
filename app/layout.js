export const metadata = {
  title: 'Alvo Prime | Carteira de Imóveis',
  description: 'Vitrine de imóveis para corretores parceiros Alvo Prime.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: 'Arial, sans-serif', background: '#f7f4ef', color: '#282522' }}>
        {children}
      </body>
    </html>
  );
}
