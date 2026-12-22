import { API_BASE_URL, ApiError, USE_MOCK, httpRequest, parseDrfError } from './client.js';

/**
 * Загрузка файлов на бэкенд (DRF), который сохраняет их в Azure Blob Storage.
 *
 *   POST /api/files/   multipart/form-data, поле `file`
 *   201 -> { name, blob_name, size, content_type, container, url }
 *
 *   GET /api/files/
 *   200 -> [{ name, blob_name, size, last_modified }]
 *
 * Ключи Azure на фронтенде не хранятся: файл идёт на бэкенд, а тот — в Storage.
 */

export const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 25;
export const isMockUpload = USE_MOCK;

/** Ссылка для открытия файла; в mock-режиме открывать нечего. */
export const getFileUrl = (blobName) =>
  USE_MOCK ? mockUrls.get(blobName) : `${API_BASE_URL}/files/${encodeURIComponent(blobName)}/open/`;

export const isImageName = (name = '') => /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(name);

/** Mock-режим: локальные ссылки на выбранные файлы (живут до перезагрузки страницы). */
const mockUrls = new Map();

/**
 * fetch не умеет показывать прогресс отправки, поэтому используем XMLHttpRequest.
 */
const realFilesApi = {
  list({ signal } = {}) {
    return httpRequest('/files/', { signal });
  },

  upload(file, { onProgress, signal } = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}/files/`);
      xhr.setRequestHeader('Accept', 'application/json');

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        let data = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          data = null;
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
          return;
        }

        if (xhr.status === 413) {
          reject(
            new ApiError(`Файл слишком большой (лимит ${MAX_UPLOAD_MB} МБ).`, { status: 413, raw: data })
          );
          return;
        }

        const { message, fieldErrors } = parseDrfError(data, xhr.status);
        const fileError = fieldErrors.file;
        reject(
          new ApiError(fileError || message, { status: xhr.status, fieldErrors, raw: data })
        );
      };

      xhr.onerror = () =>
        reject(
          new ApiError(`Нет связи с сервером (${API_BASE_URL}). Проверьте, запущен ли DRF.`, {
            status: 0,
          })
        );

      xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'));
      if (signal) signal.addEventListener('abort', () => xhr.abort());

      const form = new FormData();
      form.append('file', file);
      xhr.send(form);
    });
  },
};

/** Имитация для mock-режима: файл никуда не отправляется. */
const mockFiles = [];

const mockFilesApi = {
  list() {
    return Promise.resolve([...mockFiles]);
  },

  upload(file, { onProgress } = {}) {
    return new Promise((resolve) => {
      let progress = 0;
      const timer = setInterval(() => {
        progress = Math.min(100, progress + 20);
        onProgress?.(progress);
        if (progress >= 100) {
          clearInterval(timer);
          const blobName = `mock-${Date.now().toString(36)}-${file.name}`;
          mockUrls.set(blobName, URL.createObjectURL(file));
          mockFiles.unshift({
            name: file.name,
            blob_name: blobName,
            size: file.size,
            last_modified: new Date().toISOString(),
          });
          resolve({
            name: file.name,
            blob_name: blobName,
            size: file.size,
            content_type: file.type || 'application/octet-stream',
            container: 'mock',
            url: null,
          });
        }
      }, 150);
    });
  },
};

export const filesApi = USE_MOCK ? mockFilesApi : realFilesApi;
