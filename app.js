// Visão da diretoria: lê dados/resumo.json (publicado todo dia às 6h30 pelo Apps Script da v2) e monta a página.
// Sem bibliotecas externas: os gráficos são desenhados aqui mesmo.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dm = function (dia) { var p = String(dia).split('-'); return p[2] + '/' + p[1]; };
  var dma = function (dia) { var p = String(dia).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var urlSegura = function (u) { return /^https?:\/\//i.test(u) ? u : '#'; };

  // Variação contra a semana anterior, sempre dita em texto (não só pela cor)
  function compara(atual, anterior) {
    var d = atual - anterior;
    if (d === 0) return '<span class="igual">= igual</span> à semana anterior (' + anterior + ')';
    // Cor neutra de propósito: volume menor não é, por si, notícia ruim; a seta e o número dizem o que mudou
    return '<span class="igual">' + (d > 0 ? '▲ +' : '▼ ') + d + '</span> sobre a semana anterior (' + anterior + ')';
  }

  function numeros(r) {
    var itens = [
      ['noticias', 'Notícias no painel'], ['veiculos', 'Veículos diferentes'], ['tier1', 'Na grande imprensa'],
      ['redes', 'Posts em redes sociais'], ['unem', 'UNEM e porta-vozes'], ['sensiveis', 'Temas sensíveis']
    ];
    $('numeros').innerHTML = itens.map(function (i) {
      var n = r.numeros[i[0]];
      return '<div class="num"><div class="valor">' + n.atual + '</div><div class="rotulo">' + i[1] + '</div>' +
        '<div class="compara">' + compara(n.atual, n.anterior) + '</div></div>';
    }).join('');
    $('parcial').textContent = 'Semana atual, parcial (de ' + dm(r.parcial.inicio) + ' até ' + dm(r.parcial.ate) + '): ' +
      r.parcial.noticias + ' notícias até agora.';
  }

  function tendencia(r) {
    // Desenha na largura real do quadro, para o texto do gráfico não encolher no celular
    var s = r.serie, L = Math.max(300, Math.min(760, $('tendencia').clientWidth || 600)), A = L < 500 ? 210 : 240;
    var me = 36, md = 26, mt = 16, mb = 34;
    var series = [['noticias', 'Notícias no painel', '#047857'], ['sensiveis', 'Temas sensíveis', '#F59E0B'], ['unem', 'UNEM e porta-vozes', '#0F172A']];
    var max = Math.max(1, Math.max.apply(null, s.map(function (p) { return p.noticias; })));
    var x = function (i) { return me + (s.length === 1 ? (L - me - md) / 2 : i * (L - me - md) / (s.length - 1)); };
    var y = function (v) { return mt + (A - mt - mb) * (1 - v / max); };
    var svg = '<svg viewBox="0 0 ' + L + ' ' + A + '" role="img" aria-label="Notícias por semana desde o início do monitoramento">';
    [0, 0.5, 1].forEach(function (f) {
      var v = Math.round(max * f);
      svg += '<line x1="' + me + '" x2="' + (L - md) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E2E8F0"/>' +
        '<text x="' + (me - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="#64748B">' + v + '</text>';
    });
    s.forEach(function (p, i) {
      svg += '<text x="' + x(i) + '" y="' + (A - 12) + '" text-anchor="middle" font-size="12" fill="#64748B">' + dm(p.inicio) + (p.parcial || p.incompleta ? '*' : '') + '</text>';
    });
    series.forEach(function (se) {
      var pts = s.map(function (p, i) { return x(i) + ',' + y(p[se[0]]); }).join(' ');
      svg += '<polyline points="' + pts + '" fill="none" stroke="' + se[2] + '" stroke-width="3" stroke-linejoin="round"/>';
      s.forEach(function (p, i) {
        svg += '<circle cx="' + x(i) + '" cy="' + y(p[se[0]]) + '" r="4" fill="' + (p.parcial || p.incompleta ? '#FDFDFB' : se[2]) + '" stroke="' + se[2] + '" stroke-width="2"/>';
      });
    });
    $('tendencia').innerHTML = svg + '</svg>';
    $('legenda-tendencia').innerHTML = series.map(function (se) { return '<span style="--cor:' + se[2] + '">' + se[1] + '</span>'; }).join('') +
      '<span style="--cor:transparent">* semana incompleta (início do monitoramento em ' + dm(r.inicioMonitoramento) + ', ou semana em andamento)</span>';
  }

  function temas(r) {
    $('temas').innerHTML = r.temas.length ? r.temas.map(function (t) {
      var d = t.atual - t.anterior;
      return '<span class="chip">' + esc(t.tema) + ' <small>' + t.atual + (d > 0 ? ' · ▲ +' + d : d < 0 ? ' · ▼ ' + d : '') + '</small></span>';
    }).join('') : '<p class="vazio">Sem temas registrados na semana.</p>';
  }

  function barras(alvo, linhas) {
    var max = Math.max(1, Math.max.apply(null, linhas.map(function (l) { return l[1]; }).concat([0])));
    $(alvo).innerHTML = linhas.length ? linhas.map(function (l) {
      return '<div class="barra"><span class="nome" title="' + esc(l[0]) + '">' + esc(l[0]) + '</span>' +
        '<span class="trilho"><span class="cheio" style="display:block;width:' + Math.round(100 * l[1] / max) + '%"></span></span>' +
        '<span class="qtd">' + l[1] + '</span></div>';
    }).join('') : '<p class="vazio">Sem registros na semana.</p>';
  }

  function noticias(alvo, itens, comTemas) {
    $(alvo).innerHTML = itens.length ? itens.map(function (n) {
      return '<li>' + (comTemas && n.temas && n.temas.length ? n.temas.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '<br>' : '') +
        '<a href="' + esc(urlSegura(n.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(n.titulo) + '</a>' +
        '<div class="meta">' + esc(n.veiculo) + ' · ' + dm(n.data) + '</div></li>';
    }).join('') : '<li class="vazio">Nada registrado na semana.</li>';
  }

  function render(r) {
    $('titulo-semana').textContent = 'Semana de ' + dm(r.semana.inicio) + ' a ' + dma(r.semana.fim);
    var g = new Date(r.geradoEm);
    $('atualizado').textContent = 'Atualizado em ' + g.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + ' às ' +
      g.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }) +
      ' · comparação com a semana de ' + dm(r.semanaAnterior.inicio) + ' a ' + dm(r.semanaAnterior.fim);
    numeros(r);
    tendencia(r);
    temas(r);
    barras('players', r.players.map(function (p) { return [p.nome, p.atual]; }));
    noticias('sensiveis', r.sensiveis, true);
    noticias('destaques', r.destaques, false);
    var nomesTier = { 'Tier 1': 'Grande imprensa', 'Tier 2': 'Regional', 'Tier 3': 'Especializado', 'Tier 4': 'Outros' };
    barras('por-tier', ['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4'].map(function (t) { return [nomesTier[t], r.ondeSaiu.tier[t] || 0]; }));
    // Enquanto o estado do fato não é identificado (quase tudo sai como "Nacional"), o quadro não informa: fica oculto
    var est = r.ondeSaiu.estado, totEst = Object.keys(est).reduce(function (a, e) { return a + est[e]; }, 0);
    $('quadro-estado').hidden = !totEst || (est['Nacional'] || 0) / totEst >= 0.8;
    barras('por-estado', Object.keys(r.ondeSaiu.estado).sort(function (a, b) { return r.ondeSaiu.estado[b] - r.ondeSaiu.estado[a]; })
      .map(function (e) { return [e, r.ondeSaiu.estado[e]]; }));
  }

  var dados = window.__RESUMO__; // usado só na prévia local; no site, vem do arquivo
  if (dados) { render(dados); return; }
  fetch('dados/resumo.json', { cache: 'no-store' })
    .then(function (resp) { if (!resp.ok) throw new Error(resp.status); return resp.json(); })
    .then(render)
    .catch(function () { $('titulo-semana').textContent = 'Não foi possível carregar os dados agora. Tente de novo em alguns minutos.'; });
})();
