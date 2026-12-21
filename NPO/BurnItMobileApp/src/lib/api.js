import { Platform } from 'react-native';
import { API_BASE_URL } from '../config';

let authToken = null;
let onUnauthorized = () => {};
export const setAuthToken = (t) => { authToken = t; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body, form, timeout = 20000 } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new ApiError(e.name === 'AbortError' ? 'Strežnik se ne odziva.' : `Ni povezave s strežnikom (${API_BASE_URL}). Preveri LOCAL_IP in Wi-Fi. [${e.message}]`, 0);
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && authToken) onUnauthorized();
    throw new ApiError(data.message || `Napaka (${res.status})`, res.status, data);
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body: body ?? {} }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload,
};

// Pošlje slike kot multipart/form-data (polje "images").
// Uporabimo XMLHttpRequest: novi fetch v Expo SDK 58 ne podpira React Native
// zapisa datotek { uri, name, type } v FormData, XHR pa ga podpira zanesljivo.
async function upload(path, uris, fields = {}) {
  const form = new FormData();
  for (let i = 0; i < uris.length; i += 1) {
    const name = `face_${i}.jpg`;
    if (Platform.OS === 'web') {
      const blob = await (await fetch(uris[i])).blob();
      form.append('images', blob, name);
    } else {
      form.append('images', { uri: uris[i], name, type: 'image/jpeg' });
    }
  }
  Object.entries(fields).forEach(([k, v]) => form.append(k, String(v)));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}${path}`);
    xhr.setRequestHeader('Accept', 'application/json');
    if (authToken) xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
    xhr.timeout = 60000;
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText || '{}'); } catch { /* ni JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) { resolve(data); return; }
      if (xhr.status === 401 && authToken) onUnauthorized();
      reject(new ApiError(data.message || `Napaka (${xhr.status})`, xhr.status, data));
    };
    xhr.onerror = () => reject(new ApiError(`Nalaganje slike ni uspelo (${API_BASE_URL}). Preveri, ali sta telefon in računalnik v istem Wi-Fi omrežju.`, 0));
    xhr.ontimeout = () => reject(new ApiError('Strežnik se predolgo ne odziva.', 0));
    xhr.send(form);
  });
}
