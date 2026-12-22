import { useCallback, useEffect, useState } from 'react';
import { MAX_UPLOAD_MB, filesApi, getFileUrl, isMockUpload } from '../api/filesApi.js';
import { CloseIcon, FileIcon, RefreshIcon, UploadIcon } from '../components/Icons.jsx';

const MAX_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

const STATUS_LABELS = {
  queued: 'В очереди',
  uploading: 'Загрузка',
  done: 'Загружен',
  error: 'Ошибка',
};

let nextId = 1;

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function statusText(item) {
  if (item.status === 'uploading') {
    return item.progress >= 100 ? 'Сохранение в Azure…' : `Загрузка ${item.progress}%`;
  }
  return STATUS_LABELS[item.status];
}

function isRetryable(item) {
  return item.status === 'error' && item.file.size > 0 && item.file.size <= MAX_BYTES;
}

export function FileUploadPage({ onToast }) {
  const [items, setItems] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [storedFiles, setStoredFiles] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const loadFiles = useCallback(async () => {
    setListLoading(true);
    setListError('');
    try {
      setStoredFiles(await filesApi.list());
    } catch (err) {
      setListError(err.message || 'Не удалось получить список файлов.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const patchItem = useCallback((id, patch) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const addFiles = (fileList) => {
    const added = Array.from(fileList).map((file) => {
      const empty = file.size === 0;
      const tooBig = file.size > MAX_BYTES;
      return {
        id: nextId++,
        file,
        status: empty || tooBig ? 'error' : 'queued',
        progress: 0,
        error: empty ? 'Файл пустой' : tooBig ? `Больше ${MAX_UPLOAD_MB} МБ` : '',
        result: null,
      };
    });
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
  };

  const handleInputChange = (event) => {
    addFiles(event.target.files);
    event.target.value = ''; // чтобы можно было выбрать тот же файл ещё раз
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    if (!uploading) addFiles(event.dataTransfer.files);
  };

  const removeItem = (id) => setItems((prev) => prev.filter((item) => item.id !== id));
  const retryItem = (id) => patchItem(id, { status: 'queued', progress: 0, error: '' });
  const clearAll = () => setItems([]);

  const queued = items.filter((item) => item.status === 'queued');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (uploading || queued.length === 0) return;

    setUploading(true);
    let ok = 0;
    let failed = 0;

    // файлы отправляются по очереди, чтобы не перегружать бэкенд
    for (const item of queued) {
      patchItem(item.id, { status: 'uploading', progress: 0, error: '' });
      try {
        const result = await filesApi.upload(item.file, {
          onProgress: (progress) => patchItem(item.id, { progress }),
        });
        patchItem(item.id, { status: 'done', progress: 100, result });
        ok += 1;
      } catch (err) {
        patchItem(item.id, { status: 'error', error: err.message || 'Ошибка загрузки' });
        failed += 1;
      }
    }

    setUploading(false);
    if (ok > 0) loadFiles();
    if (failed === 0) {
      onToast?.(`Загружено файлов: ${ok}.`);
    } else if (ok > 0) {
      onToast?.(`Загружено: ${ok}, с ошибкой: ${failed}.`, 'error');
    } else {
      onToast?.('Не удалось загрузить файлы.', 'error');
    }
  };

  return (
    <>
      <section className="page-head">
        <div>
          <h2 className="page-title">Загрузка файлов</h2>
          <p className="page-subtitle">
            Файлы отправляются на бэкенд и сохраняются в Azure Blob Storage.
          </p>
        </div>
        <code className="stat-code">POST /api/files/</code>
      </section>

      {isMockUpload && (
        <div className="alert alert-info">
          Включён mock-режим (<code>VITE_USE_MOCK=true</code>): файлы никуда не отправляются.
        </div>
      )}

      <form className="upload-card" onSubmit={handleSubmit}>
        <label
          className={`dropzone ${dragOver ? 'is-over' : ''} ${uploading ? 'is-disabled' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <span className="dropzone-icon">
            <UploadIcon size={22} />
          </span>
          <strong>Перетащите файлы сюда или нажмите для выбора</strong>
          <span className="dropzone-hint">
            До {MAX_UPLOAD_MB} МБ на файл. Можно выбрать несколько файлов.
          </span>
          <input
            type="file"
            multiple
            className="visually-hidden"
            onChange={handleInputChange}
            disabled={uploading}
          />
        </label>

        {items.length > 0 && (
          <ul className="file-list" aria-label="Выбранные файлы">
            {items.map((item) => (
              <li key={item.id} className={`file-row file-${item.status}`}>
                <span className="file-icon">
                  <FileIcon size={20} />
                </span>

                <div className="file-info">
                  <div className="file-name" title={item.file.name}>
                    {item.file.name}
                  </div>
                  <div className="file-meta">
                    {formatSize(item.file.size)}
                    {item.status === 'done' && item.result?.blob_name && (
                      <>
                        {' · '}
                        <code>
                          {item.result.container}/{item.result.blob_name}
                        </code>
                      </>
                    )}
                    {item.status === 'error' && (
                      <span className="file-error-text"> · {item.error}</span>
                    )}
                  </div>
                  {item.status === 'uploading' && (
                    <div
                      className="progress"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progress}
                    >
                      <div className="progress-bar" style={{ width: `${item.progress}%` }} />
                    </div>
                  )}
                </div>

                <span className={`file-status file-status-${item.status}`}>
                  {statusText(item)}
                </span>

                <div className="file-actions">
                  {isRetryable(item) && (
                    <button
                      type="button"
                      className="btn-icon-plain"
                      title="Повторить"
                      aria-label="Повторить"
                      disabled={uploading}
                      onClick={() => retryItem(item.id)}
                    >
                      <RefreshIcon />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-icon-plain"
                    title="Убрать из списка"
                    aria-label="Убрать из списка"
                    disabled={item.status === 'uploading'}
                    onClick={() => removeItem(item.id)}
                  >
                    <CloseIcon size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="upload-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={clearAll}
            disabled={uploading || items.length === 0}
          >
            Очистить список
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={uploading || queued.length === 0}
          >
            <UploadIcon />
            {uploading
              ? 'Загрузка…'
              : queued.length > 0
                ? `Загрузить (${queued.length})`
                : 'Загрузить'}
          </button>
        </div>
      </form>

      <section className="upload-card">
        <div className="page-head">
          <h3 className="page-title">
            Загруженные файлы{!listLoading && !listError && ` (${storedFiles.length})`}
          </h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadFiles}
            disabled={listLoading}
          >
            <RefreshIcon />
            Обновить
          </button>
        </div>

        {listError && <div className="alert alert-error">{listError}</div>}

        {listLoading && storedFiles.length === 0 && (
          <p className="page-subtitle">Загрузка списка…</p>
        )}

        {!listLoading && !listError && storedFiles.length === 0 && (
          <p className="page-subtitle">Пока нет ни одного файла.</p>
        )}

        {storedFiles.length > 0 && (
          <ul className="file-list" aria-label="Загруженные файлы">
            {storedFiles.map((file) => (
              <li key={file.blob_name}>
                <a
                  className="file-row file-link"
                  href={getFileUrl(file.blob_name)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="file-icon">
                    <FileIcon size={20} />
                  </span>
                  <div className="file-info">
                    <div className="file-name" title={file.name}>
                      {file.name}
                    </div>
                    <div className="file-meta">
                      {formatSize(file.size)}
                      {' · '}
                      {new Date(file.last_modified).toLocaleString('ru-RU')}
                    </div>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
