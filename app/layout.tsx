import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Brentor.ai",
  description: "Portal SaaS de Análise de Empresas com IA",
};

const GLOBAL_STYLES = `
:root {
  --bg-900: #0a0e17; --bg-800: #0e1320; --bg-700: #131a2a; --bg-600: #1a2336;
  --surface: #141b2b; --surface-2: #1b2438; --line: #25304a; --line-soft: #1e2740;
  --brand-700: #1d4ed8; --brand-600: #2563eb; --brand-500: #3b82f6; --brand-400: #60a5fa;
  --brand-glow: rgba(59, 130, 246, .35);
  --accent: #22d3ee; --accent-soft: rgba(34, 211, 238, .12);
  --text: #e8edf7; --text-soft: #b3bdd2; --text-mute: #7b86a1; --text-faint: #586073;
  --green: #34d399; --amber: #fbbf24; --red: #f87171;
  --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 22px;
  --shadow: 0 10px 30px rgba(0, 0, 0, .45);
  --sidebar-w: 248px; --topbar-h: 64px;
  --font: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { height: 100%; }
body { font-family: var(--font); background: radial-gradient(1200px 600px at 80% -10%, #16223c 0%, transparent 55%), radial-gradient(900px 500px at -5% 100%, #11203a 0%, transparent 50%), var(--bg-900);
  color: var(--text); font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased; }
a { color: var(--brand-400); text-decoration: none; }
button { font-family: inherit; cursor: pointer; }
input, textarea, select { font-family: inherit; }
svg { width: 18px; height: 18px; flex: 0 0 auto; }
.app { display: grid; grid-template-columns: var(--sidebar-w) 1fr; min-height: 100vh; }
.sidebar { background: linear-gradient(180deg, #0c1322, #0a0e17); border-right: 1px solid var(--line-soft); display: flex; flex-direction: column; padding: 14px; position: sticky; top: 0; height: 100vh; overflow: hidden; }
.sidebar .brand { padding: 4px 8px 10px; flex: 0 0 auto; display: inline-flex; align-items: center; gap: 11px; user-select: none; }
.brand .mark { width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center; flex: 0 0 auto; background: linear-gradient(150deg, var(--brand-500), var(--brand-700)); }
.brand .name { font-weight: 800; font-size: 20px; letter-spacing: -.4px; }
.sidebar nav { flex: 1 1 auto; overflow-y: auto; min-height: 0; margin: 0 -6px; padding: 0 6px; }
.nav-group { font-size: 10.5px; text-transform: uppercase; letter-spacing: .12em; color: var(--text-faint); padding: 9px 12px 5px; font-weight: 600; }
.nav-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 12px; border-radius: 10px; color: var(--text-soft); background: transparent; border: 1px solid transparent; text-align: left; font-size: 14px; font-weight: 500; transition: background .14s; }
.nav-item:hover { background: var(--surface); color: var(--text); }
.nav-item.active { background: linear-gradient(100deg, rgba(37,99,235,.18), rgba(37,99,235,.05)); color: #fff; border-color: rgba(59,130,246,.25); }
.main { display: flex; flex-direction: column; min-width: 0; }
.topbar { height: var(--topbar-h); display: flex; align-items: center; gap: 16px; padding: 0 26px; border-bottom: 1px solid var(--line-soft); background: rgba(10,14,23,.72); }
.content { padding: 28px; max-width: 1180px; width: 100%; margin: 0 auto; }
.hero { text-align: center; padding: 8px 0; }
.hero h1 { font-size: 34px; letter-spacing: -1px; line-height: 1.12; }
.hero h1 span { background: linear-gradient(100deg, var(--brand-400), var(--accent)); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.hero p { color: var(--text-soft); max-width: 56ch; margin: 12px auto 0; font-size: 15.5px; }
.grid { display: grid; gap: 18px; }
.grid.cols-2 { grid-template-columns: repeat(2, 1fr); }
.sol-card { position: relative; background: linear-gradient(160deg, var(--surface), var(--bg-800)); border: 1px solid var(--line-soft); border-radius: var(--r-lg); padding: 22px; transition: transform .15s; text-align: left; }
.sol-card:hover { transform: translateY(-3px); border-color: rgba(59,130,246,.4); }
.sol-card h3 { font-size: 17px; letter-spacing: -.3px; color: #fff; }
.sol-card p { color: var(--text-soft); font-size: 13.5px; margin: 8px 0; }
.form-card { background: var(--surface); border: 1px solid var(--line-soft); border-radius: var(--r-lg); padding: 24px; max-width: 600px; }
.form-group { margin-bottom: 16px; }
.form-group label { display: block; font-size: 13px; color: var(--text-soft); margin-bottom: 7px; font-weight: 500; }
.input, .textarea, .select { width: 100%; background: var(--bg-800); border: 1px solid var(--line); color: var(--text); padding: 12px 14px; border-radius: var(--r-md); font-size: 14.5px; transition: border-color .15s; }
.textarea { resize: vertical; min-height: 90px; line-height: 1.5; }
.input:focus, .textarea:focus, .select:focus { outline: none; border-color: var(--brand-500); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid transparent; border-radius: var(--r-md); padding: 11px 17px; font-size: 14px; font-weight: 600; color: var(--text); background: var(--surface-2); transition: background .15s; white-space: nowrap; }
.btn:hover { background: #222d45; }
.btn.primary { background: linear-gradient(160deg, var(--brand-500), var(--brand-700)); box-shadow: 0 8px 22px var(--brand-glow); }
.btn.primary:hover { filter: brightness(1.07); }
.btn:disabled { opacity: .5; cursor: not-allowed; }
.results-panel { margin-top: 20px; }
.results-panel h2 { margin-bottom: 16px; }
.section { margin-bottom: 24px; padding: 16px; background: var(--surface); border-radius: var(--r-md); }
.section h3 { margin-bottom: 12px; font-size: 15px; }
.section p, .section li { color: var(--text-soft); font-size: 14px; line-height: 1.6; }
.section ul, .section ol { margin-left: 20px; }
.section li { margin-bottom: 8px; }
`;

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
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLES }} />
      </head>
      <body id="root" style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
