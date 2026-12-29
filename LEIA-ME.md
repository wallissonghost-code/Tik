# Painel do Bot (teste)

Bot que abre um site **seu** e preenche os campos que você escrever no painel.
Nada é salvo: sem banco, sem arquivo, sem log do conteúdo. Os valores vivem só na memória da requisição.

## Rodar no seu PC

Precisa do Node.js instalado (versão 18+).

```bash
npm install          # instala tudo e baixa o Chromium do Playwright
npm start            # sobe o painel
```

Abra no navegador: http://localhost:3000

- **Diagnóstico** → checklist: backend ok, Chromium abre, site responde, quantos campos tem.
- **Iniciar bot** → abre o site e preenche o que você digitou. O log mostra o que deu certo.

Pra ver o navegador abrindo (em vez de invisível):

```bash
HEADFUL=1 npm start
```

## Como preencher

No painel, cada linha é um campo:
- **valor**: o que o bot vai digitar (qualquer coisa).
- **seletor CSS** (opcional): onde digitar. Em branco, ele usa os campos reais na ordem.

> A tela `minha-conta.html` do RBX Hub usa campos decorativos (divs), então ali o bot vai reportar "falhou" — é esperado, porque não há campo de verdade pra preencher.

## Subir num servidor (quando quiser deixar online)

Funciona em Render / Railway / qualquer host com Node:
- Comando de build: `npm install`
- Comando de start: `npm start`
- O host define a porta pela variável `PORT` (já tratado no código).

## Futuro: puxar os valores de outra fonte

Hoje você digita os valores no painel. Pra puxar de outro lugar (um cofre/fonte **sua**),
troca-se a origem de `campos` em `/api/run` por uma leitura dessa fonte.
Use apenas credenciais suas ou de contas que você tem permissão de acessar.
