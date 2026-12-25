import './globals.css';

export const viewport = {
  themeColor: '#090806',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover'
};

export const metadata = {
  title: 'SIMBAKU — Sistem Informasi Monitoring Persediaan Bahan Baku',
  description: 'Monitoring persediaan bahan baku metode FEFO terhubung langsung ke MySQL.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SIMBAKU'
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
