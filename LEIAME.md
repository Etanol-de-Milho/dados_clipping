# Site da diretoria — como publicar e como migrar

Página de grandes números do clipping para a diretoria: semana fechada (segunda a domingo) comparada com a anterior.
Plano e decisões: `docs/PLANO_SITE_DIRETORIA.md` e `docs/DECISOES.md` (15/12/2026).

## Como funciona (3 peças)

| Peça | Onde mora | O que faz |
|---|---|---|
| Página (`index.html`, `estilo.css`, `app.js`, `robots.txt`) | Repositório do site no GitHub (separado do projeto) | Mostra os números. Não muda de uma semana para outra. |
| Dados (`dados/resumo.json`) | Mesmo repositório | Único arquivo que muda: o resumo da semana. |
| Publicador (`src/ResumoDiretoria.js`, função `publicarResumoDiretoria`) | Apps Script da v2 | Lê a planilha, monta o resumo e grava o `resumo.json` no GitHub. |

O resumo leva **só dados agregados**: totais, temas, empresas, títulos, veículos e links de matérias já públicas.
Nota, motivos, status e avaliações **não saem da planilha**. A página tem `noindex` e `robots.txt` para não aparecer no Google,
mas qualquer pessoa com o link consegue abrir (o GitHub Pages gratuito é público).

## Publicar pela primeira vez

1. **Repositório**: no GitHub, crie um repositório novo (ex.: `unem-diretoria`). Em *Settings → Emails*, deixe marcado
   "Keep my email addresses private" (assim os registros usam o e-mail `noreply` do GitHub).
2. **Arquivos**: suba o conteúdo desta pasta (`index.html`, `estilo.css`, `app.js`, `robots.txt`, `dados/resumo.json`).
   O LEIAME pode ir junto ou não.
3. **Ligar o site**: *Settings → Pages → Source: Deploy from a branch → main / (root)*. Em 1–2 minutos o endereço aparece
   ali mesmo (`https://usuario.github.io/unem-diretoria/`).
4. **Chave (token)**: em *Settings da conta → Developer settings → Fine-grained tokens → Generate new token*:
   - *Repository access*: **Only select repositories** → só o repositório do site;
   - *Permissions → Contents*: **Read and write** (nada além disso);
   - validade: até 1 ano (anote a data para renovar).
5. **Guardar a chave no Apps Script** (nunca no código): editor do Apps Script da v2 → *Configurações do projeto* →
   *Propriedades do script* → adicionar:
   - `GITHUB_TOKEN` = a chave do passo 4;
   - `GITHUB_REPO` = `usuario/unem-diretoria`.
6. **Primeira publicação**: no editor, escolha a função `publicarResumoDiretoria` e clique em *Executar*.
   Na primeira vez o Google pede autorização para "conectar a serviço externo". Depois, confira no GitHub se o
   `dados/resumo.json` foi atualizado e abra o site.
7. **Diário às 6h30** (só quando o Rodrigo pedir): *Acionadores → Adicionar acionador* → função `publicarResumoDiretoria`,
   *Baseado no tempo → Contador de dias → 6h às 7h*.

## Se algo der errado

- Site mostra "Não foi possível carregar os dados agora": o `dados/resumo.json` sumiu ou está com outro nome.
- O registro de execução diz "AVISO: propriedades … não configuradas": faltou o passo 5.
- O registro diz "O GitHub recusou a publicação (401 ou 403)": token vencido ou sem permissão. Gere outro (passo 4) e troque o `GITHUB_TOKEN`.
- O site não muda depois de publicar: o GitHub Pages leva até alguns minutos. Recarregue a página.

## Migrar (quando sair das contas pessoais)

Nada está preso ao código. Migrar é trocar contas e propriedades:

| O que | Hoje | Como trocar |
|---|---|---|
| Repositório e site | Conta pessoal do Rodrigo no GitHub | Settings → *Transfer ownership* para a conta/organização da UNEM, ou criar um repositório novo e subir esta pasta. Atualizar `GITHUB_REPO`. |
| Chave de publicação | Token da conta pessoal | Gerar novo token na conta nova (passo 4) e trocar `GITHUB_TOKEN`. Revogar o antigo. |
| Publicador | Apps Script da v2 (conta clipping.unem) | Vai junto com o projeto: `src/ResumoDiretoria.js` não tem nada de conta dentro. |
| Acionador das 6h30 | Pertence a quem o criou | Quem assumir cria o próprio acionador (passo 7) e o antigo é apagado. |
| Endereço do site | `usuario.github.io/...` | Muda com a conta. Avisar a diretoria do link novo (ou usar domínio próprio da UNEM em *Settings → Pages → Custom domain*). |
| Hospedagem em outro lugar | GitHub Pages | A pasta é estática (HTML/CSS/JS + um JSON): funciona em qualquer hospedagem. Basta o publicador gravar o `resumo.json` no novo destino. Só a função `publicarResumoDiretoria` muda. |

## Prévia local (para quem mexe no código)

Abrir o `index.html` direto do disco não carrega os dados (o navegador bloqueia). Rode um servidor simples nesta pasta,
por exemplo `python -m http.server 8765`, e abra `http://127.0.0.1:8765/`.
