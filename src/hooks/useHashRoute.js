import { useEffect, useState } from 'react';

/**
 * Минимальная навигация без react-router: маршрут лежит в hash.
 *   #/        -> '/'        (товары)
 *   #/upload  -> '/upload'  (загрузка файлов)
 * Hash-маршруты не требуют настройки nginx.
 */
function readRoute() {
  return window.location.hash.replace(/^#/, '') || '/';
}

export function useHashRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
