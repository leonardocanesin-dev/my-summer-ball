// ============================================================
// clima-ui.js — partes visuais da previsão do tempo
//
//   chipClima()        botão compacto no cabeçalho da Home (ícone + temperatura)
//   abrirDialogoClima  pop-up com o tempo ao longo do dia + botão Atualizar
//   blocoLocalClima()  escolha do local, usado na aba Configurações
//
// Os dados e as buscas ficam em clima.js.
// ============================================================

import { h } from './componentes.js';
import { horaAtual } from './datas.js';
import {
  estadoClima, precisaAtualizar, atualizarClima, usarGps, usarCidade,
  tentarDeNovo, buscarCidades, descreverTempo,
} from './clima.js';

const graus = (n) => `${Math.round(n)}°`;
const dlg = document.getElementById('dialogo-clima');

// Depois de qualquer mudança no clima: redesenha a aba e, se o pop-up
// estiver aberto, ele também.
function aoMudar(ctx) {
  return () => {
    ctx.atualizar();
    if (dlg.open) preencherDialogo(ctx);
  };
}

function horarioDaAtualizacao(estado) {
  return estado.buscadoEm
    ? new Date(estado.buscadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '';
}

// ============================================================
// Cabeçalho da Home
// ============================================================

export function chipClima(ctx) {
  const estado = estadoClima();

  // Previsão velha ou de outro dia? Busca de novo logo depois de desenhar.
  if (precisaAtualizar()) setTimeout(() => atualizarClima(aoMudar(ctx)), 0);

  // Sem local escolhido: leva para Configurações
  if (!estado.local) {
    return h('button', {
      type: 'button',
      class: 'clima-chip',
      onclick: () => { location.hash = '#config'; },
    },
      h('span', { class: 'clima-chip-icone', 'aria-hidden': 'true' }, '🌤️'),
      h('span', { class: 'clima-chip-config' }, 'Ver clima'),
    );
  }

  // Ainda sem previsão (buscando ou com erro)
  if (!estado.previsao) {
    return h('button', {
      type: 'button',
      class: 'clima-chip',
      'aria-label': 'Tempo hoje',
      onclick: () => abrirDialogoClima(ctx),
    },
      h('span', { class: 'clima-chip-icone', 'aria-hidden': 'true' }, '🌡️'),
      h('span', { class: 'clima-chip-temp' }, estado.carregando ? '…' : '—'),
    );
  }

  const p = estado.previsao;
  const agora = descreverTempo(p.atual.codigo, p.atual.dia);
  return h('button', {
    type: 'button',
    class: 'clima-chip',
    'aria-label': `Agora ${graus(p.atual.temp)}, ${agora.texto}. Toque para ver o dia.`,
    onclick: () => abrirDialogoClima(ctx),
  },
    h('span', { class: 'clima-chip-icone', 'aria-hidden': 'true' }, agora.icone),
    h('span', { class: 'clima-chip-textos' },
      h('span', { class: 'clima-chip-temp' }, graus(p.atual.temp)),
      h('span', { class: 'clima-chip-maxmin' }, `${graus(p.max)} / ${graus(p.min)}`),
    ),
  );
}

// ============================================================
// Pop-up "Tempo hoje"
// ============================================================

let ctxDialogo = null;

export function abrirDialogoClima(ctx) {
  ctxDialogo = ctx;
  preencherDialogo(ctx);
  dlg.showModal();
  // Rola a lista até a hora atual
  const linhaAgora = dlg.querySelector('.clima-linha.agora');
  if (linhaAgora) linhaAgora.scrollIntoView({ block: 'center' });
}

function preencherDialogo(ctx) {
  const estado = estadoClima();
  const corpo = dlg.querySelector('.clima-dialogo-corpo');
  const partes = [];

  if (!estado.previsao) {
    partes.push(estado.carregando
      ? h('p', { class: 'cartao-texto' }, 'Buscando previsão…')
      : h('p', { class: 'erro' }, estado.erro || 'Ainda não há previsão.'));
  } else {
    const p = estado.previsao;
    const agora = descreverTempo(p.atual.codigo, p.atual.dia);

    partes.push(
      h('div', { class: 'clima-principal' },
        h('span', { class: 'clima-icone', 'aria-hidden': 'true' }, agora.icone),
        h('div', {},
          h('div', { class: 'clima-temp' }, graus(p.atual.temp)),
          h('div', { class: 'clima-desc' }, `${agora.texto} · sensação ${graus(p.atual.sensacao)}`),
        ),
      ),
      h('p', { class: 'clima-extra' }, `Máx ${graus(p.max)} · Mín ${graus(p.min)} · Chuva ${p.chuva ?? 0}%`),
    );

    // Todas as horas de hoje; as que já passaram ficam apagadas
    const horaCheia = `${p.dia}T${horaAtual().slice(0, 2)}:00`;
    const horasDeHoje = p.horas.filter((x) => x.quando.startsWith(p.dia));
    partes.push(
      h('ul', { class: 'clima-horas-lista' },
        horasDeHoje.map((x) => {
          const t = descreverTempo(x.codigo, x.dia);
          let classe = 'clima-linha';
          if (x.quando < horaCheia) classe += ' passada';
          if (x.quando === horaCheia) classe += ' agora';
          return h('li', { class: classe },
            h('span', { class: 'clima-linha-hora' }, x.quando === horaCheia ? 'Agora' : x.hora.slice(0, 2) + 'h'),
            h('span', { class: 'clima-linha-icone', 'aria-hidden': 'true' }, t.icone),
            h('span', { class: 'clima-linha-texto' }, t.texto),
            h('strong', {}, graus(x.temp)),
            h('span', { class: 'clima-linha-chuva' }, x.chuva ? `💧${x.chuva}%` : ''),
          );
        }),
      ),
    );

    if (estado.erro) partes.push(h('p', { class: 'erro' }, estado.erro));
  }

  if (estado.local) {
    const hora = horarioDaAtualizacao(estado);
    partes.push(h('p', { class: 'clima-rodape' }, `${estado.local.nome}${hora ? ' · atualizado às ' + hora : ''}`));
  }

  corpo.replaceChildren(...partes);

  const botao = dlg.querySelector('[data-atualizar]');
  botao.disabled = estado.carregando;
  botao.textContent = estado.carregando ? 'Atualizando…' : 'Atualizar';
}

// Botões do pop-up (ligados uma vez só)
dlg.querySelector('[data-atualizar]').addEventListener('click', () => {
  if (ctxDialogo) tentarDeNovo(aoMudar(ctxDialogo));
});
for (const botao of dlg.querySelectorAll('[data-fechar]')) {
  botao.addEventListener('click', () => dlg.close());
}
dlg.addEventListener('click', (evento) => {
  if (evento.target === dlg) dlg.close(); // tocar fora fecha
});

// ============================================================
// Escolha do local (aba Configurações)
// ============================================================

let escolhendo = false;
let termo = '';
let resultados = null; // null = ainda não buscou
let buscando = false;
let erroBusca = null;

export function blocoLocalClima(ctx) {
  const estado = estadoClima();
  const mudou = aoMudar(ctx);

  const abrirBusca = () => {
    escolhendo = true;
    resultados = null;
    erroBusca = null;
    ctx.atualizar();
  };
  const gps = () => {
    escolhendo = false;
    usarGps(mudou);
  };

  // Situação atual
  let situacao;
  if (estado.carregando) situacao = 'Buscando previsão…';
  else if (estado.local) situacao = `Local atual: ${estado.local.nome}`;
  else situacao = 'Nenhum local escolhido ainda.';

  const partes = [h('p', { class: 'cartao-texto' }, situacao)];
  if (estado.erro) partes.push(h('p', { class: 'erro' }, estado.erro));

  if (!escolhendo) {
    partes.push(
      h('div', { class: 'botoes-clima' },
        h('button', { type: 'button', class: 'btn-secundario', onclick: gps }, '📍 Usar minha localização'),
        h('button', { type: 'button', class: 'btn-secundario', onclick: abrirBusca }, 'Escolher cidade'),
      ),
    );
    return partes;
  }

  // Busca de cidade
  const campo = h('input', {
    type: 'search',
    name: 'cidade',
    placeholder: 'Ex.: Curitiba',
    autocomplete: 'off',
    'aria-label': 'Nome da cidade',
    value: termo,
  });

  partes.push(
    h('form', {
      class: 'form-linha',
      onsubmit: async (evento) => {
        evento.preventDefault();
        termo = campo.value.trim();
        if (!termo) return;
        buscando = true;
        erroBusca = null;
        ctx.atualizar();
        try {
          resultados = await buscarCidades(termo);
        } catch {
          resultados = null;
          erroBusca = 'Não foi possível buscar agora (sem internet?).';
        }
        buscando = false;
        ctx.atualizar();
      },
    }, campo, h('button', { type: 'submit', class: 'btn-secundario' }, 'Buscar')),
  );

  if (buscando) partes.push(h('p', { class: 'cartao-texto' }, 'Procurando…'));
  else if (erroBusca) partes.push(h('p', { class: 'erro' }, erroBusca));
  else if (resultados && !resultados.length) partes.push(h('p', { class: 'cartao-texto' }, 'Nenhuma cidade encontrada.'));
  else if (resultados) {
    partes.push(
      h('ul', { class: 'lista-cidades' },
        resultados.map((cidade) =>
          h('li', {},
            h('button', {
              type: 'button',
              onclick: () => { escolhendo = false; usarCidade(cidade, mudou); },
            }, h('strong', {}, cidade.nome), cidade.pais ? h('span', {}, ` · ${cidade.pais}`) : null),
          ),
        ),
      ),
    );
  }

  partes.push(
    h('div', { class: 'clima-rodape' },
      h('button', { type: 'button', class: 'link', onclick: gps }, '📍 Usar minha localização'),
      h('button', { type: 'button', class: 'link', onclick: () => { escolhendo = false; ctx.atualizar(); } }, 'Cancelar'),
    ),
  );

  // Foca o campo depois que aparece na tela
  if (!buscando && !resultados) setTimeout(() => campo.focus(), 0);

  return partes;
}
