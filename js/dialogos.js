// ============================================================
// dialogos.js — janelas de criar/editar tarefas
//
// Duas janelas (definidas no index.html):
//   #dialogo-tarefa      tarefa avulsa (acontece uma vez)
//   #dialogo-recorrente  tarefa recorrente (repete em dias da semana)
// ============================================================

import { hojeISO } from './datas.js';
import { h } from './componentes.js';
import { criarTarefa, editarTarefa, excluirTarefa, buscarTarefa } from './tarefas.js';
import { criarRecorrente, editarRecorrente, excluirRecorrente, buscarRecorrente } from './recorrentes.js';
import { listarTags, criarTag } from './tags.js';

let aoMudar = () => {};      // função chamada depois de salvar/excluir (redesenha a tela)
let idTarefa = null;         // tarefa avulsa em edição (null = nova)
let idRecorrente = null;     // recorrente em edição (null = nova)

const dlgTarefa = document.getElementById('dialogo-tarefa');
const formTarefa = document.getElementById('form-tarefa');
const dlgRecorrente = document.getElementById('dialogo-recorrente');
const formRecorrente = document.getElementById('form-recorrente');
const erroDias = document.getElementById('erro-dias');

// ---------- Categoria (tags) ----------
// Cada janela tem seu próprio conjunto de tags marcadas.
// Tocar numa tag marca/desmarca. "+ Nova tag" cria e já marca.

const seletores = {
  tarefa: { form: formTarefa, marcadas: new Set(), criando: false },
  recorrente: { form: formRecorrente, marcadas: new Set(), criando: false },
};

function prepararTags(tipo, tagsDaTarefa) {
  const s = seletores[tipo];
  s.marcadas = new Set(tagsDaTarefa || []);
  s.criando = false;
  desenharTags(tipo);
}

function desenharTags(tipo) {
  const s = seletores[tipo];
  const caixa = s.form.querySelector('[data-seletor-tags]');
  const redesenhar = () => desenharTags(tipo);

  const opcoes = listarTags().map((tag) =>
    h('button', {
      type: 'button',
      class: 'tag-opcao',
      style: `--cor-tag:${tag.cor}`,
      'aria-pressed': String(s.marcadas.has(tag.id)),
      onclick: () => {
        if (s.marcadas.has(tag.id)) s.marcadas.delete(tag.id);
        else s.marcadas.add(tag.id);
        redesenhar();
      },
    }, tag.nome),
  );

  let nova;
  if (s.criando) {
    const campo = h('input', {
      type: 'text',
      maxlength: '24',
      placeholder: 'Nome da nova tag',
      'aria-label': 'Nome da nova tag',
      autocomplete: 'off',
    });
    const criar = () => {
      const tag = criarTag(campo.value);
      if (tag) s.marcadas.add(tag.id);
      s.criando = false;
      redesenhar();
    };
    const cancelar = () => {
      s.criando = false;
      redesenhar();
    };
    // Enter cria a tag (em vez de salvar a tarefa); Esc cancela só a tag
    campo.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter') { evento.preventDefault(); criar(); }
      if (evento.key === 'Escape') { evento.preventDefault(); cancelar(); }
    });
    nova = h('span', { class: 'nova-tag' },
      campo,
      h('button', { type: 'button', class: 'btn-secundario', onclick: criar }, 'Criar'),
      h('button', { type: 'button', class: 'mini', 'aria-label': 'Cancelar nova tag', onclick: cancelar }, '×'),
    );
    setTimeout(() => campo.focus(), 0);
  } else {
    nova = h('button', {
      type: 'button',
      class: 'tag-opcao tag-nova',
      onclick: () => { s.criando = true; redesenhar(); },
    }, '+ Nova tag');
  }

  caixa.replaceChildren(...opcoes, nova);
}

// ---------- Botão Excluir com confirmação em dois toques ----------
// 1º toque: o botão fica vermelho e pergunta "Excluir?".
// 2º toque: exclui. (Não usamos confirm() do navegador porque alguns
// navegadores bloqueiam essa caixinha e o botão parecia não funcionar.)

function ligarBotaoExcluir(botao, excluir) {
  botao.addEventListener('click', () => {
    if (botao.dataset.confirmando) {
      excluir();
    } else {
      botao.dataset.confirmando = '1';
      botao.classList.add('confirmando');
      botao.textContent = 'Excluir?';
    }
  });
}

// Volta o botão ao normal (chamado sempre que a janela abre).
function resetarBotaoExcluir(botao) {
  delete botao.dataset.confirmando;
  botao.classList.remove('confirmando');
  botao.textContent = 'Excluir';
}

// ---------- Tarefa avulsa ----------

export function abrirDialogoTarefa(id = null, dataPadrao = hojeISO()) {
  idTarefa = id;
  const tarefa = id ? buscarTarefa(id) : null;
  const f = formTarefa.elements;

  document.getElementById('titulo-dialogo-tarefa').textContent = tarefa ? 'Editar tarefa' : 'Nova tarefa';
  f.titulo.value = tarefa ? tarefa.titulo : '';
  f.data.value = tarefa ? tarefa.data : dataPadrao;
  f.horario.value = tarefa ? tarefa.horario : '';
  f.obs.value = tarefa ? tarefa.obs : '';
  prepararTags('tarefa', tarefa ? tarefa.tags : []);
  const botaoExcluir = formTarefa.querySelector('[data-excluir]');
  resetarBotaoExcluir(botaoExcluir);
  botaoExcluir.hidden = !tarefa; // só dá para excluir o que já existe

  dlgTarefa.showModal();
  if (!tarefa) f.titulo.focus();
}

formTarefa.addEventListener('submit', (evento) => {
  evento.preventDefault(); // não recarregar a página
  const f = formTarefa.elements;
  const valores = {
    titulo: f.titulo.value,
    data: f.data.value,
    horario: f.horario.value,
    obs: f.obs.value,
    tags: [...seletores.tarefa.marcadas],
  };
  if (!valores.titulo.trim()) return f.titulo.focus();

  if (idTarefa) editarTarefa(idTarefa, valores);
  else criarTarefa(valores);

  dlgTarefa.close();
  aoMudar();
});

ligarBotaoExcluir(formTarefa.querySelector('[data-excluir]'), () => {
  excluirTarefa(idTarefa);
  dlgTarefa.close();
  aoMudar();
});

// ---------- Tarefa recorrente ----------

function marcarDias(dias) {
  for (const caixa of formRecorrente.querySelectorAll('input[name="dias"]')) {
    caixa.checked = dias.includes(Number(caixa.value));
  }
  erroDias.hidden = true;
}

function diasMarcados() {
  return [...formRecorrente.querySelectorAll('input[name="dias"]:checked')].map((c) => Number(c.value));
}

export function abrirDialogoRecorrente(id = null) {
  idRecorrente = id;
  const rec = id ? buscarRecorrente(id) : null;
  const f = formRecorrente.elements;

  document.getElementById('titulo-dialogo-recorrente').textContent = rec ? 'Editar tarefa recorrente' : 'Nova tarefa recorrente';
  f.titulo.value = rec ? rec.titulo : '';
  f.horario.value = rec ? rec.horario : '';
  f.obs.value = rec ? rec.obs : '';
  marcarDias(rec ? rec.dias : [1, 2, 3, 4, 5]); // nova: sugere dias úteis
  prepararTags('recorrente', rec ? rec.tags : []);
  const botaoExcluir = formRecorrente.querySelector('[data-excluir]');
  resetarBotaoExcluir(botaoExcluir);
  botaoExcluir.hidden = !rec;

  dlgRecorrente.showModal();
  if (!rec) f.titulo.focus();
}

formRecorrente.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const f = formRecorrente.elements;
  const valores = {
    titulo: f.titulo.value,
    horario: f.horario.value,
    obs: f.obs.value,
    dias: diasMarcados(),
    tags: [...seletores.recorrente.marcadas],
  };
  if (!valores.titulo.trim()) return f.titulo.focus();
  if (!valores.dias.length) {
    erroDias.hidden = false;
    return;
  }

  if (idRecorrente) editarRecorrente(idRecorrente, valores);
  else criarRecorrente(valores);

  dlgRecorrente.close();
  aoMudar();
});

ligarBotaoExcluir(formRecorrente.querySelector('[data-excluir]'), () => {
  excluirRecorrente(idRecorrente); // some de todos os dias
  dlgRecorrente.close();
  aoMudar();
});

// Atalhos "Todos os dias", "Dias úteis", "Fim de semana"
for (const botao of formRecorrente.querySelectorAll('[data-dias]')) {
  botao.addEventListener('click', () => marcarDias(botao.dataset.dias.split(',').map(Number)));
}
formRecorrente.addEventListener('change', () => { erroDias.hidden = true; });

// ---------- Comportamentos comuns às duas janelas ----------

export function iniciarDialogos(callback) {
  aoMudar = callback;

  for (const dlg of [dlgTarefa, dlgRecorrente]) {
    dlg.querySelector('[data-cancelar]').addEventListener('click', () => dlg.close());
    dlg.querySelector('[data-limpar-horario]').addEventListener('click', () => {
      dlg.querySelector('input[name="horario"]').value = '';
    });
    // Fechar tocando fora da janela (no fundo escurecido)
    dlg.addEventListener('click', (evento) => {
      if (evento.target === dlg) dlg.close();
    });
    // "Gerenciar tags": fecha a janela e abre Configurações → Tags
    dlg.querySelector('[data-gerenciar-tags]').addEventListener('click', () => {
      dlg.close();
      location.hash = '#config';
      setTimeout(() => document.getElementById('config-tags')?.scrollIntoView({ block: 'start' }), 50);
    });
  }
}
