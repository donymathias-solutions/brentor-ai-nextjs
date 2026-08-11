import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brentor.ai",
  description: "Portal SaaS de Análise de Empresas com IA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style>{`
          :root {
            --bg-900: #0a0e17;
            --bg-800: #0e1320;
            --surface: #141b2b;
            --line: #25304a;
            --brand-500: #3b82f6;
            --brand-700: #1d4ed8;
            --text: #e8edf7;
            --text-soft: #b3bdd2;
            --accent: #22d3ee;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'Inter', sans-serif;
            background: #0a0e17;
            color: var(--text);
            font-size: 15px;
          }
          .app { display: grid; grid-template-columns: 248px 1fr; min-height: 100vh; }
          .sidebar { background: #0c1322; border-right: 1px solid var(--line); padding: 14px; }
          .main { display: flex; flex-direction: column; }
          .content { flex: 1; padding: 24px; }
          input, textarea, select { background: var(--bg-800); border: 1px solid var(--line); color: var(--text); padding: 12px; border-radius: 8px; font-family: inherit; }
          button { background: var(--brand-500); color: white; border: none; padding: 11px 17px; border-radius: 8px; cursor: pointer; font-weight: 600; }
          button:hover { background: var(--brand-700); }
        `}</style>
      </head>
      <body id="root" style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
