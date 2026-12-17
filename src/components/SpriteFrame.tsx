import { useEffect, useId, useState, type CSSProperties, type ChangeEvent } from 'react';
import { useApp } from '../state/AppContext';

type SpriteVariant = 'hero' | 'gear' | 'crest' | 'catalog';

interface SpriteFrameProps {
  assetKey?: string;
  src?: string;
  alt: string;
  variant?: SpriteVariant;
  accent?: string;
  className?: string;
  hideControls?: boolean;
  imgClassName?: string;
}

/**
 * Marco de sprite con imagen original (pixelated) y selector de archivo local.
 * El archivo se convierte a Data URL y se persiste en localStorage por assetKey.
 * Si la imagen falla, se muestra un aviso textual explícito; nunca arte inventado.
 */
export function SpriteFrame({
  assetKey,
  src,
  alt,
  variant = 'gear',
  accent = '#3e3166',
  className = '',
  hideControls = false,
  imgClassName = '',
}: SpriteFrameProps) {
  const { sprites, setSpriteFromFile, clearSprite } = useApp();
  const inputId = useId();
  const [failed, setFailed] = useState(false);
  const custom = Boolean(assetKey && sprites[assetKey]);
  const displaySrc = custom && assetKey ? sprites[assetKey] : src;

  useEffect(() => {
    setFailed(false);
  }, [displaySrc]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && assetKey) {
      await setSpriteFromFile(assetKey, file);
    }
    // Permite volver a seleccionar el mismo archivo.
    event.target.value = '';
  };

  const style = { '--accent': accent } as CSSProperties;

  return (
    <div
      className={`sprite-frame sprite-frame--${variant}${custom ? ' is-custom' : ''}${failed ? ' is-missing' : ''} ${className}`.trim()}
      style={style}
    >
      {!displaySrc || failed ? (
        <div className="sprite-missing" role="img" aria-label={`${alt}: sprite no disponible`}>
          <span>SPRITE</span>
          <span>NO DISP.</span>
        </div>
      ) : (
        <img
          className={`sprite-img ${imgClassName}`.trim()}
          src={displaySrc}
          alt={alt}
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}

      {custom && <span className="sprite-local">LOCAL</span>}

      {!hideControls && assetKey && (
        <>
          <input
            id={inputId}
            className="sr-only sprite-file-input"
            type="file"
            accept="image/png,image/webp,image/jpeg"
            onChange={handleFile}
          />
          <div className="sprite-controls">
            <label className="sprite-ctl" htmlFor={inputId} title={`Subir sprite local para ${alt}`}>
              CAMBIAR
            </label>
            {custom && (
              <button
                type="button"
                className="sprite-ctl sprite-ctl--reset"
                onClick={() => clearSprite(assetKey)}
                title="Restaurar el sprite original"
              >
                RESET
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
