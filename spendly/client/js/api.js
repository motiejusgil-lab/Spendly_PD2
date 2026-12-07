import { CONFIG } from './config.js';

export class ApiError extends Error {
  constructor(message, status = 0, fieldErrors = {}, code = '') {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }
}
let csrfToken;
let csrfRequest;

export async function csrf() {
  if (csrfToken) return csrfToken;
  csrfRequest ??= request('/auth/csrf')
    .then(({ data }) => {
      const token = data?.csrfToken;
      if (typeof token !== 'string' || !token) {
        throw new ApiError('Serveris nepateikė saugos žetono.');
      }
      csrfToken = token;
      return csrfToken;
    })
    .finally(() => {
      csrfRequest = undefined;
    });
  return csrfRequest;
}

const messages = {
  401: 'Sesija baigėsi. Prisijunkite iš naujo.',
  403: 'Neturite teisės atlikti šio veiksmo arba saugos žetonas nebegalioja.',
  404: 'Įrašas nerastas.',
  409: 'Veiksmas konfliktuoja su esamais duomenimis.',
  422: 'Patikrinkite įvestus duomenis.',
  429: 'Per daug užklausų. Pabandykite vėliau.',
};

export async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const options = { method, body, headers, credentials: 'same-origin', signal };
  if (isMutation) headers['X-CSRF-Token'] = await csrf();
  let result;
  try {
    result = await send(path, options);
  } catch (error) {
    if (!isMutation || error.code !== 'CSRF_INVALID') throw error;
    if (csrfToken === headers['X-CSRF-Token']) csrfToken = undefined;
    headers['X-CSRF-Token'] = await csrf();
    result = await send(path, options);
  }
  if (path === '/auth/login' && typeof result.csrfToken === 'string') {
    csrfToken = result.csrfToken;
  } else if (path === '/auth/logout' && isMutation) {
    csrfToken = undefined;
  }
  return result;
}

async function send(path, options) {
  let response;
  try {
    response = await fetch(CONFIG.apiBase + path, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(
      'Nepavyko susisiekti su serveriu. Patikrinkite ryšį ir bandykite dar kartą.',
    );
  }
  if (response.status === 204) return { data: null };
  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }
  if (!response.ok) {
    if (response.status >= 500)
      throw new ApiError('Serverio klaida. Pabandykite vėliau.', response.status);
    const knownError = [401, 403, 404, 409, 422, 429].includes(response.status);
    const message = knownError
      ? result?.error?.message || messages[response.status]
      : 'Nepavyko atlikti užklausos.';
    throw new ApiError(
      message,
      response.status,
      knownError ? result?.error?.fieldErrors || {} : {},
      knownError ? result?.error?.code || '' : '',
    );
  }
  if (!result || !Object.hasOwn(result, 'data'))
    throw new ApiError('Netinkamas serverio atsakymas.');
  return result;
}
export function query(params) {
  const q = new URLSearchParams(
    Object.entries(params)
      .map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
      .filter(([, v]) => v !== '' && v !== undefined && v !== null),
  );
  return q.size ? '?' + q.toString() : '';
}
