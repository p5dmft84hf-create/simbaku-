import './globals.css';

export const metadata = {
  title: 'SIMBAKU — Sistem Informasi Monitoring Persediaan Bahan Baku',
  description: 'Monitoring persediaan bahan baku metode FEFO terhubung langsung ke MySQL.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
