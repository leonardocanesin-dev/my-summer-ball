// ============================================================
// clima.js — previsão do tempo de hoje
//
// Fonte: Open-Meteo (https://open-meteo.com) — gratuito, sem cadastro
// e sem chave. Enviamos a ele só a latitude/longitude, arredondadas
// (precisão de ~1 km), ou o nome da cidade digitado.
//
// Onde fica salvo: dentro dos dados do app, em dados.clima:
//   { local: { fonte: 'gps' | 'cidade', lat, lon, nome },
//     previsao: { ... }, buscadoEm: 'data ISO' }
//
// A previsão é guardada por 30 minutos para não buscar a cada toque.
// ============================================================

import { obterDados, salvar } from './storage.js';
import { hojeISO } from './datas.js';

const VALIDADE_MS = 30 * 60 * 1000; // 30 minutos

// Estado temporário (só enquanto o app está aberto)
let carregando = false;
let erro = null; // texto de erro para mostrar no cartão

function gravar(parcial) {
  const dados = obterDados();
  dados.clima = { ...(dados.clima || {}), ...parcial };
  salvar();
}

// Arredonda a coordenada para 2 casas (~1 km): suficiente para o clima.
function arredondar(n) {
  return Math.round(n * 100) / 100;
}

// Tudo o que o cartão precisa saber para se desenhar.
export function estadoClima() {
  const c = obterDados().clima || {};
  return {
    local: c.local || null,
    previsao: c.previsao || null,
    buscadoEm: c.buscadoEm || null,
    carregando,
    erro,
  };
}

// Precisa buscar de novo? (tem local, e a previsão é velha ou de outro dia)
// Depois de um erro não tenta sozinho de novo — só pelo botão.
export function precisaAtualizar() {
  const c = obterDados().clima;
  if (!c || !c.local || carregando || erro) return false;
  if (!c.previsao || !c.buscadoEm) return true;
  if (!c.previsao.horas?.[0]?.quando) return true; // formato antigo

  if (Date.now() - new Date(c.buscadoEm).getTime() > VALIDADE_MS) return true;
  return c.previsao.dia !== hojeISO();
}

// Busca a localização (se for GPS) e a previsão. Chama aoMudar() no
// início e no fim, para o cartão mostrar "Buscando..." e depois o resultado.
export async function atualizarClima(aoMudar) {
  const c = obterDados().clima;
  if (carregando || !c || !c.local) return;

  carregando = true;
  erro = null;
  aoMudar();

  try {
    let local = c.local;
    if (local.fonte === 'gps') {
      const posicao = await posicaoAtual();
      local = { ...local, lat: arredondar(posicao.coords.latitude), lon: arredondar(posicao.coords.longitude) };
    }
    const previsao = await buscarPrevisao(local.lat, local.lon);
    gravar({ local, previsao, buscadoEm: new Date().toISOString() });
  } catch (e) {
    erro = mensagemDeErro(e);
  }

  carregando = false;
  aoMudar();
}

// "Usar minha localização"
export function usarGps(aoMudar) {
  gravar({ local: { fonte: 'gps', nome: 'Sua localização' }, previsao: null, buscadoEm: null });
  erro = null;
  atualizarClima(aoMudar);
}

// Escolheu uma cidade da lista de resultados
export function usarCidade(cidade, aoMudar) {
  gravar({
    local: { fonte: 'cidade', lat: cidade.lat, lon: cidade.lon, nome: cidade.nome },
    previsao: null,
    buscadoEm: null,
  });
  erro = null;
  atualizarClima(aoMudar);
}

// "Tentar de novo" / "Atualizar"
export function tentarDeNovo(aoMudar) {
  erro = null;
  atualizarClima(aoMudar);
}

// Procura cidades pelo nome (até 5 resultados).
export async function buscarCidades(nome) {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?count=5&language=pt&format=json&name=' +
    encodeURIComponent(nome);
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error('rede');
  const json = await resposta.json();
  return (json.results || []).map((r) => ({
    nome: [r.name, r.admin1].filter(Boolean).join(' – '),
    pais: r.country || '',
    lat: arredondar(r.latitude),
    lon: arredondar(r.longitude),
  }));
}

// ---------- Funções internas ----------

function posicaoAtual() {
  return new Promise((resolver, rejeitar) => {
    if (!('geolocation' in navigator)) {
      rejeitar({ code: 2 });
      return;
    }
    navigator.geolocation.getCurrentPosition(resolver, rejeitar, {
      enableHighAccuracy: false, // a localização aproximada basta e gasta menos bateria
      timeout: 15000,
      maximumAge: VALIDADE_MS,
    });
  });
}

async function buscarPrevisao(lat, lon) {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,apparent_temperature,weather_code,is_day' +
    '&hourly=temperature_2m,weather_code,precipitation_probability,is_day' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    // 2 dias: à noite, as "próximas horas" continuam pela madrugada
    '&timezone=auto&forecast_days=2';

  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error('rede');
  const j = await resposta.json();

  // Guardamos só o necessário, num formato simples
  return {
    dia: j.daily.time[0],
    atual: {
      temp: j.current.temperature_2m,
      sensacao: j.current.apparent_temperature,
      codigo: j.current.weather_code,
      dia: j.current.is_day === 1,
    },
    max: j.daily.temperature_2m_max[0],
    min: j.daily.temperature_2m_min[0],
    chuva: j.daily.precipitation_probability_max[0],
    horas: j.hourly.time.map((t, i) => ({
      quando: t,             // 'AAAA-MM-DDTHH:MM'
      hora: t.slice(11, 16), // 'HH:MM'
      temp: j.hourly.temperature_2m[i],
      codigo: j.hourly.weather_code[i],
      chuva: j.hourly.precipitation_probability[i],
      dia: j.hourly.is_day[i] === 1,
    })),
  };
}

function mensagemDeErro(e) {
  if (e && e.code === 1) {
    return 'A permissão de localização foi negada. No iPhone: Ajustes → Privacidade → Serviços de Localização. Ou escolha uma cidade.';
  }
  if (e && (e.code === 2 || e.code === 3)) {
    return 'Não foi possível descobrir sua localização agora. Tente de novo ou escolha uma cidade.';
  }
  return 'Não foi possível buscar a previsão (sem internet?). Tente de novo mais tarde.';
}

// Códigos de tempo da OMM (usados pelo Open-Meteo) → ícone e texto
export function descreverTempo(codigo, eDia = true) {
  if (codigo === 0) return { icone: eDia ? '☀️' : '🌙', texto: 'Céu limpo' };
  if (codigo === 1) return { icone: eDia ? '🌤️' : '🌙', texto: 'Poucas nuvens' };
  if (codigo === 2) return { icone: '⛅', texto: 'Parcialmente nublado' };
  if (codigo === 3) return { icone: '☁️', texto: 'Nublado' };
  if (codigo === 45 || codigo === 48) return { icone: '🌫️', texto: 'Neblina' };
  if (codigo >= 51 && codigo <= 57) return { icone: '🌦️', texto: 'Garoa' };
  if (codigo === 61) return { icone: '🌧️', texto: 'Chuva fraca' };
  if (codigo === 63) return { icone: '🌧️', texto: 'Chuva moderada' };
  if (codigo === 65) return { icone: '🌧️', texto: 'Chuva forte' };
  if (codigo === 66 || codigo === 67) return { icone: '🌧️', texto: 'Chuva congelante' };
  if (codigo >= 71 && codigo <= 77) return { icone: '❄️', texto: 'Neve' };
  if (codigo === 80) return { icone: '🌦️', texto: 'Pancadas de chuva fracas' };
  if (codigo === 81) return { icone: '🌧️', texto: 'Pancadas de chuva' };
  if (codigo === 82) return { icone: '🌧️', texto: 'Pancadas de chuva fortes' };
  if (codigo === 85 || codigo === 86) return { icone: '🌨️', texto: 'Pancadas de neve' };
  if (codigo === 95) return { icone: '⛈️', texto: 'Trovoadas' };
  if (codigo === 96 || codigo === 99) return { icone: '⛈️', texto: 'Trovoadas com granizo' };
  return { icone: '🌡️', texto: 'Tempo' };
}
