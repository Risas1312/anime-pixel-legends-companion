import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * useState persistido en localStorage. Si el JSON guardado está corrupto o no
 * existe, vuelve al valor inicial sin romper la aplicación.
 */
export function usePersistentState<T>(
  key: string,
  initialValue: T | (() => T),
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      // localStorage no disponible o JSON inválido: se usa el valor inicial.
    }
    return typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
  });

  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [key, value]);

  return [value, setValue, storageAvailable];
}

/** Lee un objeto JSON de localStorage con validación básica. */
export function readStoredRecord(key: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) result[k] = v;
    }
    return result;
  } catch {
    return {};
  }
}

/** Convierte un File de imagen a Data URL; si es muy grande, lo reduce sin suavizado. */
export async function imageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen PNG, WEBP o JPG.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('La imagen supera los 12 MB. Recorta el sprite antes de subirlo.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });

  // localStorage suele limitar ~5 MB por origen: si la imagen es pesada, se
  // reescala a 384 px manteniendo el pixel-art nítido (sin interpolación).
  if (dataUrl.length <= 1_400_000) return dataUrl;

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxSide = 384;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No se pudo procesar la imagen.'));
        return;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('La imagen no se pudo decodificar.'));
    img.src = dataUrl;
  });
}

/** Hook auxiliar para generar IDs cortos estables en toasts. */
export function useStableId(prefix: string): () => string {
  const next = useCallback(() => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, [prefix]);
  return next;
}
