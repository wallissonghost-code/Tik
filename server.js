// Backend do painel de teste.
// Regras de seguranca deste projeto:
//  - NADA e salvo: sem banco, sem arquivo, sem log de valores. Tudo vive so na memoria da requisicao.
//  - Use apenas em sites seus ou que voce tem permissao para acessar.
import express from 'express';
import { chromium } from 'playwright';

const app = express();
app.use(express.json({ limit: '64kb' }));
app.use(express.static('public'));

const PORT = Number(process.env.PORT || 3000);
// Headless true por padrao (necessario em servidor). Rode com HEADFUL=1 pra ver o navegador no seu PC.
const HEADLESS = process.env.HEADFUL ? false : true;

// ---- Diagnostico: checklist de verde/vermelho ----
app.get('/api/diagnostico', async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url : '';
  const checks = [];
  const add = (nome, ok, info) => checks.push({ nome, ok, info: info || '' });

  add('Backend online', true, 'servidor respondendo');

  let browser;
  try {
    browser = await chromium.launch({ headless: HEADLESS });
    add('Chromium abre', true, 'navegador iniciou');
  } catch (e) {
    add('Chromium abre', false, String(e.message || e));
    return res.json({ checks });
  }

  if (url) {
    try {
      const page = await browser.newPage();
      const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      add('Site responde', !!resp && resp.ok(), resp ? ('HTTP ' + resp.status()) : 'sem resposta');
      const n = await page.locator('input, textarea, [contenteditable="true"]').count();
      add('Campos preenchiveis encontrados', n > 0, n + ' campo(s)');
      await page.close();
    } catch (e) {
      add('Site responde', false, String(e.message || e));
    }
  } else {
    add('Site responde', false, 'informe uma URL no painel');
  }

  await browser.close();
  res.json({ checks });
});

// ---- Executar o bot: abre a URL e preenche os campos que vieram do painel ----
// Body esperado: { url, campos: [{ valor, seletor? }] }
//  - "valor": o texto que voce quer escrever (voce decide "qualquer" coisa)
//  - "seletor" (opcional): CSS do campo. Se vazio, ele usa os campos na ordem em que aparecem.
app.post('/api/run', async (req, res) => {
  const { url, campos } = req.body || {};
  const log = [];
  const push = (m) => log.push(m);

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ ok: false, log: ['Faltou a URL do site.'] });
  }
  const lista = Array.isArray(campos) ? campos.filter(c => c && typeof c.valor === 'string') : [];
  if (lista.length === 0) {
    return res.status(400).json({ ok: false, log: ['Nenhum valor para preencher. Escreva o que o bot deve digitar.'] });
  }

  let browser;
  try {
    push('Abrindo navegador...');
    browser = await chromium.launch({ headless: HEADLESS });
    const page = await browser.newPage();

    push('Indo para: ' + url);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });

    // Campos reais disponiveis na pagina, na ordem
    const reais = page.locator('input, textarea, [contenteditable="true"]');
    const qtdReais = await reais.count();
    push('Campos preenchiveis na pagina: ' + qtdReais);

    let i = 0;
    for (const campo of lista) {
      try {
        let alvo;
        if (campo.seletor && campo.seletor.trim()) {
          alvo = page.locator(campo.seletor.trim()).first();
        } else {
          alvo = reais.nth(i);
        }
        await alvo.fill(campo.valor, { timeout: 5000 });
        push('OK -> preenchido "' + mascarar(campo.valor) + '" em ' + (campo.seletor || ('campo #' + (i + 1))));
      } catch (e) {
        // Campos decorativos (divs) nao sao preenchiveis; reporta sem quebrar.
        push('FALHOU -> ' + (campo.seletor || ('campo #' + (i + 1))) + ': ' + short(e.message));
      }
      i++;
    }

    push('Pronto. Fechando (nada foi salvo).');
    await browser.close();
    res.json({ ok: true, log });
  } catch (e) {
    if (browser) await browser.close().catch(() => {});
    push('Erro geral: ' + short(e.message || String(e)));
    res.status(500).json({ ok: false, log });
  }
});

// Mostra so o comeco do valor no log, pra nao expor nada sensivel na tela.
function mascarar(v) {
  if (v.length <= 2) return '*'.repeat(v.length);
  return v.slice(0, 2) + '*'.repeat(Math.min(6, v.length - 2));
}
function short(m) { return String(m || '').split('\n')[0].slice(0, 120); }

app.listen(PORT, () => console.log('Painel do bot em http://localhost:' + PORT));
