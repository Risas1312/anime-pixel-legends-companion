import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { imageFileToDataUrl, readStoredRecord } from '../hooks/usePersistentState';

const SPRITES_KEY = 'apl.v1.sprites';

export type ToastTone = 'info' | 'success' | 'error';
interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppContextValue {
  sprites: Record<string, string>;
  setSpriteFromFile: (assetKey: string, file: File) => Promise<boolean>;
  clearSprite: (assetKey: string) => void;
  notify: (message: string, tone?: ToastTone) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [sprites, setSprites] = useState<Record<string, string>>(() => readStoredRecord(SPRITES_KEY));
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);
  const toastId = useRef(0);

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const persist = useCallback((next: Record<string, string>): boolean => {
    try {
      window.localStorage.setItem(SPRITES_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }, []);

  const setSpriteFromFile = useCallback(
    async (assetKey: string, file: File): Promise<boolean> => {
      try {
        const dataUrl = await imageFileToDataUrl(file);
        const next = { ...sprites, [assetKey]: dataUrl };
        if (!persist(next)) {
          notify('No se pudo guardar el sprite: almacenamiento lleno. Prueba con una imagen más pequeña o restablece otro sprite.', 'error');
          return false;
        }
        setSprites(next);
        notify('Sprite local guardado en este navegador.', 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'No se pudo cargar la imagen.', 'error');
        return false;
      }
    },
    [notify, persist, sprites],
  );

  const clearSprite = useCallback(
    (assetKey: string) => {
      if (!(assetKey in sprites)) return;
      const next = { ...sprites };
      delete next[assetKey];
      setSprites(next);
      if (!persist(next)) {
        notify('No se pudo actualizar localStorage, pero el sprite volvió al original en esta sesión.', 'error');
        return;
      }
      notify('Sprite original restaurado.', 'info');
    },
    [notify, persist, sprites],
  );

  const value = useMemo<AppContextValue>(
    () => ({ sprites, setSpriteFromFile, clearSprite, notify }),
    [sprites, setSpriteFromFile, clearSprite, notify],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="true">
        {toast && (
          <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
            <span className="toast__marker" aria-hidden="true" />
            <span>{toast.message}</span>
            <button type="button" className="toast__close" onClick={() => setToast(null)} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
