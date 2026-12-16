/* FACHA TECHNOLOGY ULTRA v11.0 — OpenAI GPT-only technical diagnostics. */
(() => {
  'use strict';

  const ACCESS_SESSION_KEY = 'ftx_private_access_code_session';
  const ENDPOINT = '/.netlify/functions/gpt-diagnostic';
  const $ = (selector) => document.querySelector(selector);
  const resultsBox = () => $('#resultado-ai');
  const resultsContainer = () => $('#resultado-ai-container');
  const statusBox = () => $('#ftx-ai-status');
  const runButton = () => $('#ftx-ai-run');
  let lastCase = null;
  let lastReport = null;

  function setStatus(message, state = 'busy') {
    const node = statusBox();
    if (!node) return;
    node.hidden = false;
    node.dataset.state = state;
    node.textContent = String(message || '');
  }

  function createText(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = String(value ?? '');
    return node;
  }

  function cleanSource(source) {
    try {
      const url = new URL(String(source?.url || ''));
      if (!['https:', 'http:'].includes(url.protocol)) return null;
      return { url: url.href, title: String(source?.title || url.hostname).slice(0, 180) };
    } catch {
      return null;
    }
  }

  function addSources(parent, sources) {
    if (!Array.isArray(sources) || !sources.length) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'ftx-ai-sources';
    wrapper.appendChild(createText('h4', '', 'Fuentes consultadas por GPT'));
    const list = document.createElement('ul');
    for (const raw of sources.slice(0, 14)) {
      const source = cleanSource(raw);
      if (!source) continue;
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = source.title;
      item.appendChild(link);
      list.appendChild(item);
    }
    if (list.children.length) {
      wrapper.appendChild(list);
      parent.appendChild(wrapper);
    }
  }

  function addQueries(parent, queries) {
    if (!Array.isArray(queries) || !queries.length) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'ftx-ai-queries';
    wrapper.appendChild(createText('b', '', 'Búsquedas realizadas: '));
    wrapper.appendChild(createText('span', '', queries.join(' · ')));
    parent.appendChild(wrapper);
  }

  function renderReport(data) {
    const card = document.createElement('section');
    card.className = 'ftx-ai-engine ftx-ai-openai';
    const head = document.createElement('div');
    head.className = 'ftx-ai-engine-head';
    head.appendChild(createText('span', 'ftx-ai-engine-mark', 'GPT'));
    const title = document.createElement('div');
    title.appendChild(createText('h3', '', 'OpenAI GPT · Diagnóstico técnico'));
    title.appendChild(createText('p', '', `Modelo: ${data.model || 'configurado en Netlify'} · Investigación web integrada`));
    head.appendChild(title);
    card.appendChild(head);
    card.appendChild(createText('div', 'ftx-ai-output', data.text));
    addQueries(card, data.searchQueries);
    addSources(card, data.citations);
    return card;
  }

  async function postJson(payload) {
    let response;
    try {
      response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload)
      });
    } catch (cause) {
      const error = new Error('No se pudo contactar la función de Netlify. Comprueba la conexión a Internet y que la función gpt-diagnostic esté publicada.');
      error.code = 'FUNCTION_NETWORK_ERROR';
      error.cause = cause;
      throw error;
    }

    const raw = await response.text();
    let data = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { error: raw.slice(0, 300) || `Respuesta no válida (HTTP ${response.status}).` };
    }

    if (!response.ok || data.ok !== true) {
      const error = new Error(data.error || `El servidor respondió HTTP ${response.status}.`);
      error.status = response.status;
      error.code = data.diagnosticCode || `HTTP_${response.status}`;
      throw error;
    }
    return data;
  }

  function reportText() {
    const current = lastCase || {};
    const report = lastReport || {};
    const lines = [
      'FACHA TECHNOLOGY — INFORME DE DIAGNÓSTICO CON OPENAI GPT',
      `Fecha: ${new Date().toLocaleString('es-MX')}`,
      `Dispositivo: ${current.device || ''}`,
      `Marca / modelo: ${current.model || 'No especificado'}`,
      `Síntomas: ${current.symptoms || ''}`,
      `Pruebas realizadas: ${current.tests || 'No especificadas'}`,
      '',
      '==================================================',
      'OPENAI GPT — DIAGNÓSTICO TÉCNICO',
      '==================================================',
      report.text || 'No hay informe disponible.'
    ];
    if (report.searchQueries?.length) {
      lines.push('', 'BÚSQUEDAS REALIZADAS:');
      report.searchQueries.forEach(query => lines.push(`- ${query}`));
    }
    if (report.citations?.length) {
      lines.push('', 'FUENTES CONSULTADAS:');
      report.citations.forEach(source => {
        const clean = cleanSource(source);
        if (clean) lines.push(`- ${clean.title}: ${clean.url}`);
      });
    }
    lines.push('', 'NOTA: El análisis es documental. No confirma físicamente una avería. Realiza y registra mediciones de banco antes de reparar o cotizar.');
    return lines.join('\n');
  }

  function addReportActions() {
    const result = resultsBox();
    if (!result || !lastReport) return;
    result.querySelector('.ftx-ai-report-actions')?.remove();
    const row = document.createElement('div');
    row.className = 'ftx-ai-report-actions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn-secondary';
    button.textContent = 'Descargar informe técnico (.txt)';
    button.addEventListener('click', () => {
      const blob = new Blob([reportText()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `FTX-diagnostico-GPT-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    row.appendChild(button);
    result.appendChild(row);
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const savedCode = sessionStorage.getItem(ACCESS_SESSION_KEY);
      const codeField = $('#ftx-ai-access-code');
      if (savedCode && codeField && !codeField.value) codeField.value = savedCode;
    } catch (error) {
      console.warn('[Facha AI] No se pudo leer el código de esta sesión.', error);
    }
  });

  window.diagnosticar = async function diagnosticar() {
    const device = $('#device-ai')?.value || '';
    const model = $('#brand-model-ai')?.value.trim() || '';
    const symptoms = $('#symptoms-ai')?.value.trim() || '';
    const tests = $('#tests-ai')?.value.trim() || '';
    const accessCode = $('#ftx-ai-access-code')?.value.trim() || '';
    const result = resultsBox();
    const container = resultsContainer();
    const button = runButton();

    if (!result || !container || !button) {
      setStatus('No se encontraron los elementos del formulario de diagnóstico. Actualiza el portal y vuelve a intentar.', 'error');
      return;
    }
    if (!device || symptoms.length < 8) {
      setStatus('Selecciona el dispositivo y describe la falla con al menos 8 caracteres.', 'error');
      container.style.display = 'block';
      result.replaceChildren();
      return;
    }
    if (!accessCode) {
      setStatus('Escribe el código privado configurado por el administrador en Netlify.', 'error');
      $('#ftx-ai-access-code')?.focus();
      return;
    }

    try {
      sessionStorage.setItem(ACCESS_SESSION_KEY, accessCode);
    } catch (storageError) {
      console.warn('[Facha AI] No se pudo guardar el código en esta sesión; se usará el valor introducido.', storageError);
    }

    button.disabled = true;
    button.classList.add('is-loading');
    container.style.display = 'block';
    result.replaceChildren();
    lastCase = { device, model, symptoms, tests };
    lastReport = null;
    setStatus('GPT está investigando el modelo, contrastando fuentes técnicas y preparando el plan de pruebas…', 'busy');

    try {
      const data = await postJson({ device, model, symptoms, tests, accessCode });
      lastReport = data;
      result.appendChild(renderReport(data));
      const notice = document.createElement('div');
      notice.className = 'ftx-ai-final-notice';
      notice.appendChild(createText('strong', '', 'Diagnóstico GPT completado'));
      notice.appendChild(createText('p', '', 'El informe se basa en análisis y fuentes consultadas. No confirma una avería física: realiza las pruebas de banco indicadas antes de cotizar o sustituir piezas.'));
      result.appendChild(notice);
      addReportActions();
      setStatus('COMPLETADO · OpenAI GPT realizó el diagnóstico y la búsqueda web.', 'success');
    } catch (error) {
      const code = error.code ? ` Código: ${error.code}.` : '';
      const warning = createText('div', 'ftx-ai-final-notice is-warning', `${error.message || 'No se pudo completar el diagnóstico.'}${code}`);
      result.appendChild(warning);
      setStatus(error.message || 'No se pudo completar el diagnóstico GPT.', 'error');
      console.error('[Facha AI] Diagnostic request failed:', { status: error.status, code: error.code });
    } finally {
      button.disabled = false;
      button.classList.remove('is-loading');
    }
  };
})();
