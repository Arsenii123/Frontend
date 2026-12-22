import { useEffect, useState } from 'react';
import { MAX_UPLOAD_MB, filesApi, getFileUrl, isImageName } from '../api/filesApi.js';
import { BoxIcon, UploadIcon } from './Icons.jsx';

/** Картинка по имени blob-а; если её нет или она не открывается — значок-заглушка. */
export function Thumb({ blobName, size = 44 }) {
  const [failed, setFailed] = useState(false);
  const url = blobName ? getFileUrl(blobName) : undefined;

  useEffect(() => setFailed(false), [blobName]);

  return (
    <span className="thumb" style={{ width: size, height: size }}>
      {url && !failed ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <BoxIcon size={Math.round(size / 2)} />
      )}
    </span>
  );
}

/** Выбор картинки из загруженных файлов или загрузка новой. value — blob_name. */
export function ImagePicker({ value, onChange, onBusyChange, disabled }) {
  const [images, setImages] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadImages = async () => {
    const files = await filesApi.list();
    setImages(files.filter((file) => isImageName(file.blob_name)));
  };

  const toggleLibrary = async () => {
    setOpen(!open);
    if (open) return;
    setError('');
    try {
      await loadImages();
    } catch (err) {
      setError(err.message || 'Не удалось получить список файлов.');
    }
  };

  const handleUpload = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!isImageName(file.name)) return setError('Выберите файл изображения.');
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      return setError(`Файл больше ${MAX_UPLOAD_MB} МБ.`);
    }

    setError('');
    setBusy(true);
    onBusyChange?.(true);
    try {
      const result = await filesApi.upload(file);
      onChange(result.blob_name);
      if (open) await loadImages();
    } catch (err) {
      setError(err.message || 'Ошибка загрузки');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="field field-full">
      <label>Картинка</label>
      <div className="image-picker-row">
        <Thumb blobName={value} size={72} />
        <label className="btn btn-secondary btn-sm">
          <UploadIcon />
          {busy ? 'Загрузка…' : 'Загрузить новую'}
          <input
            type="file"
            accept="image/*"
            className="visually-hidden"
            onChange={handleUpload}
            disabled={disabled || busy}
          />
        </label>
        <button type="button" className="btn btn-secondary btn-sm" onClick={toggleLibrary}>
          {open ? 'Скрыть галерею' : 'Из загруженных'}
        </button>
        {value && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>
            Убрать
          </button>
        )}
      </div>

      {error && <span className="field-error">{error}</span>}

      {open && (
        <div className="image-grid">
          {images.map((file) => (
            <button
              key={file.blob_name}
              type="button"
              className={`image-option ${value === file.blob_name ? 'is-selected' : ''}`}
              title={file.name}
              aria-label={file.name}
              aria-pressed={value === file.blob_name}
              onClick={() => onChange(file.blob_name)}
            >
              <Thumb blobName={file.blob_name} size={72} />
            </button>
          ))}
          {images.length === 0 && !error && (
            <span className="dropzone-hint">Загруженных картинок пока нет.</span>
          )}
        </div>
      )}
    </div>
  );
}
