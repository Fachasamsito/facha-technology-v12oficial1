import { timingSafeEqual } from 'node:crypto';

const MODEL = process.env.OPENAI_MODEL || 'gpt-6.2-sol';
const MAX_SYMPTOMS = 5000;
const MAX_TESTS = 5000;
const RATE_LIMIT_PER_MINUTE = 4;
const REQUEST_TIMEOUT_MS = 48_000;
const rateBuckets = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store, max-age=0',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer'
    }
  });
}

function safeEquals(provided, expected) {
  if (typeof provided !== 'string' || !expected) return false;
  const left = Buffer.from(provided, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

function rateAllowed(ip) {
  const now = Date.now();
  const item = rateBuckets.get(ip);
  if (item && now - item.startedAt < 60_000) {
    if (item.count >= RATE_LIMIT_PER_MINUTE) return false;
    item.count += 1;
    return true;
  }
  rateBuckets.set(ip, { startedAt: now, count: 1 });
  if (rateBuckets.size > 500) {
    for (const [key, value] of rateBuckets) {
      if (now - value.startedAt > 60_000) rateBuckets.delete(key);
    }
  }
  return true;
}

function cleanUrl(value) {
  try {
    const parsed = new URL(String(value || ''));
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

function extractResponse(data) {
  const textParts = [];
  const citations = [];
  const queries = [];
  let searchExecuted = false;

  for (const item of Array.isArray(data?.output) ? data.output : []) {
    if (item?.type === 'web_search_call') {
      if (!item.status || item.status === 'completed') searchExecuted = true;
      const action = item.action || {};
      if (action.query) queries.push(String(action.query));
      if (Array.isArray(action.queries)) queries.push(...action.queries.map(String));
    }

    if (item?.type !== 'message') continue;
    for (const block of Array.isArray(item.content) ? item.content : []) {
      if (block?.type !== 'output_text') continue;
      if (block.text) textParts.push(String(block.text));
      for (const annotation of Array.isArray(block.annotations) ? block.annotations : []) {
        if (annotation?.type !== 'url_citation') continue;
        const url = cleanUrl(annotation.url);
        if (url) citations.push({
          title: String(annotation.title || new URL(url).hostname).slice(0, 180),
          url
        });
      }
    }
  }

  const text = String(data?.output_text || textParts.join('\n\n')).trim();
  const uniqueCitations = [...new Map(citations.map(item => [item.url, item])).values()].slice(0, 14);
  const uniqueQueries = [...new Set(queries.map(value => value.trim()).filter(Boolean))].slice(0, 10);

  return { text, citations: uniqueCitations, queries: uniqueQueries, searchExecuted };
}

function buildInstructions() {
  return `Eres el asistente de diagnóstico técnico de Facha Technology, un taller de reparación de celulares, computadoras, consolas, impresoras, televisores, redes y electrónica. Eres el único motor de IA de esta edición. Analiza el caso desde cero; no esperes informes de otras IA.\n\n` +
    `Usa obligatoriamente la herramienta web_search para investigar el modelo exacto, los síntomas y los procedimientos técnicos pertinentes. Prioriza documentación oficial del fabricante, manuales de servicio, boletines técnicos, centros de soporte y fuentes técnicas reputadas. No inventes citas ni digas que consultaste una página si no aparece en los resultados.\n\n` +
    `Entrega la respuesta en español, clara para un técnico de taller, con estas secciones: 1) RESUMEN DEL CASO; 2) DIAGNÓSTICO DIFERENCIAL con máximo 4 causas ordenadas por plausibilidad cualitativa (alta/media/baja, nunca porcentajes); 3) PLAN DE PRUEBAS paso a paso, priorizando pruebas no destructivas; para cada prueba indica objetivo, herramienta, procedimiento seguro y cómo interpretar el resultado; 4) HERRAMIENTAS Y REFACCIONES que podrían requerirse, sin inventar números de parte; 5) PRECAUCIONES; 6) INFORMACIÓN QUE FALTA; 7) CONCLUSIÓN PARA LA ORDEN DE SERVICIO.\n\n` +
    `Distingue claramente hechos respaldados por fuentes de hipótesis e inferencias. No declares confirmada una avería sin mediciones físicas. No inventes precios, tiempos, números de parte ni valores eléctricos específicos si no hay documentación para el modelo exacto. Si las fuentes discrepan o no permiten confirmar una hipótesis, indícalo. No afirmes que realizaste pruebas físicas.\n\n` +
    `Seguridad: advierte sobre baterías de litio hinchadas o dañadas, líquidos, riesgo de incendio, alta tensión, fuentes ATX, CRT y capacitores. No instruyas a personas no capacitadas a abrir fuentes de alimentación ni trabajar en equipos conectados a la red. Prioriza la protección de datos y exige autorización antes de restablecer, formatear o reinstalar. El diagnóstico ayuda al técnico, pero no sustituye las mediciones de banco.`;
}

function providerError(status, data) {
  const code = String(data?.error?.code || data?.error?.type || '');
  const message = String(data?.error?.message || `OpenAI respondió HTTP ${status}.`).slice(0, 500);

  if (status === 401 || code.includes('invalid_api_key')) {
    return { status: 502, diagnosticCode: 'OPENAI_INVALID_KEY', message: 'OpenAI rechazó la clave API. Comprueba OPENAI_API_KEY en las variables de Netlify.' };
  }
  if (status === 429 || code.includes('quota') || code.includes('rate_limit')) {
    return { status: 429, diagnosticCode: 'OPENAI_QUOTA_OR_RATE_LIMIT', message: `OpenAI rechazó la solicitud por cuota o límite de uso. Revisa la facturación y los límites de la API. Detalle: ${message}` };
  }
  if (status === 403) {
    return { status: 502, diagnosticCode: 'OPENAI_ACCESS_DENIED', message: `OpenAI denegó el acceso al modelo o a una herramienta. Comprueba los permisos de tu proyecto. Detalle: ${message}` };
  }
  if (status === 404) {
    return { status: 502, diagnosticCode: 'OPENAI_MODEL_NOT_FOUND', message: `El modelo configurado no está disponible para este proyecto. Revisa OPENAI_MODEL. Detalle: ${message}` };
  }
  return { status: 502, diagnosticCode: 'OPENAI_PROVIDER_ERROR', message: `OpenAI no pudo completar el diagnóstico. Detalle: ${message}` };
}

export default async function handler(request, context) {
  if (request.method === 'GET') {
    const missing = [];
    if (!process.env.OPENAI_API_KEY) missing.push('OPENAI_API_KEY');
    if (!process.env.FTX_AI_ACCESS_CODE) missing.push('FTX_AI_ACCESS_CODE');
    if (missing.length) {
      return json({ ok: false, service: 'Facha Technology GPT Diagnostic', status: 'misconfigured', missing }, 503);
    }
    return json({
      ok: true,
      service: 'Facha Technology GPT Diagnostic',
      status: 'online',
      method: 'POST',
      model: MODEL,
      message: 'La función está publicada y las variables requeridas están presentes. Esto no sustituye una prueba de API.'
    });
  }

  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Método no permitido. Usa POST.' }, 405);
  }

  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return json({ ok: false, error: 'Origen no permitido.' }, 403);
  }

  const accessSecret = process.env.FTX_AI_ACCESS_CODE;
  if (!accessSecret) {
    return json({ ok: false, error: 'Falta configurar FTX_AI_ACCESS_CODE en las variables de entorno de Netlify (ámbito Functions).' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'La solicitud no contiene JSON válido.' }, 400);
  }

  const suppliedCode = String(body?.accessCode || '').slice(0, 128);
  if (!safeEquals(suppliedCode, accessSecret)) {
    return json({ ok: false, error: 'Código de acceso incorrecto. Solicita el código al administrador del taller.' }, 401);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return json({ ok: false, error: 'Falta configurar OPENAI_API_KEY en Netlify (ámbito Functions).' }, 503);
  }

  const ip = context?.ip || request.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (!rateAllowed(ip)) {
    return json({ ok: false, error: 'Límite temporal del taller alcanzado. Espera un minuto antes de intentarlo de nuevo.' }, 429);
  }

  const device = String(body?.device || '').trim().slice(0, 80);
  const model = String(body?.model || '').trim().slice(0, 140);
  const symptoms = String(body?.symptoms || '').trim().slice(0, MAX_SYMPTOMS);
  const tests = String(body?.tests || '').trim().slice(0, MAX_TESTS);

  if (!device || symptoms.length < 8) {
    return json({ ok: false, error: 'Selecciona el dispositivo y describe los síntomas con al menos 8 caracteres.' }, 400);
  }

  const input = [
    'CASO TÉCNICO PARA DIAGNÓSTICO',
    `Tipo de dispositivo: ${device}`,
    `Marca/modelo: ${model || 'No especificado'}`,
    `Síntomas y comportamiento observado: ${symptoms}`,
    `Pruebas realizadas: ${tests || 'No especificadas'}`,
    '',
    'Investiga con web_search y entrega el informe técnico solicitado en las instrucciones. Identifica el modelo exacto antes de atribuirle procedimientos o especificaciones.'
  ].join('\n');

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL,
        store: false,
        reasoning: { effort: 'medium' },
        instructions: buildInstructions(),
        tools: [{ type: 'web_search' }],
        tool_choice: 'required',
        max_output_tokens: 3000,
        input
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const issue = providerError(response.status, data);
      console.error('[gpt-diagnostic] OpenAI provider error', {
        status: response.status,
        diagnosticCode: issue.diagnosticCode,
        requestId: response.headers.get('x-request-id') || undefined
      });
      return json({ ok: false, error: issue.message, diagnosticCode: issue.diagnosticCode }, issue.status);
    }

    const extracted = extractResponse(data);
    if (!extracted.text) {
      return json({ ok: false, error: 'OpenAI respondió, pero no devolvió texto utilizable. Intenta de nuevo.', diagnosticCode: 'EMPTY_MODEL_OUTPUT' }, 502);
    }
    if (!extracted.searchExecuted) {
      return json({ ok: false, error: 'El modelo no confirmó la ejecución de la búsqueda web. Intenta de nuevo.', diagnosticCode: 'WEB_SEARCH_NOT_CONFIRMED' }, 502);
    }

    return json({
      ok: true,
      engine: 'OpenAI GPT',
      model: MODEL,
      searchExecuted: true,
      searchQueries: extracted.queries,
      text: extracted.text.slice(0, 22_000),
      citations: extracted.citations,
      completedAt: new Date().toISOString()
    });
  } catch (error) {
    const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    console.error('[gpt-diagnostic] Provider request failed', {
      name: error?.name || 'Error',
      diagnosticCode: timeout ? 'OPENAI_TIMEOUT' : 'OPENAI_CONNECTION',
      requestId: undefined
    });
    return json({
      ok: false,
      diagnosticCode: timeout ? 'OPENAI_TIMEOUT' : 'OPENAI_CONNECTION',
      error: timeout
        ? 'El diagnóstico de GPT superó el tiempo de espera. Intenta de nuevo con una descripción más breve.'
        : 'La función de Netlify no pudo comunicarse con OpenAI. Revisa los registros de gpt-diagnostic.'
    }, timeout ? 504 : 502);
  }
}
