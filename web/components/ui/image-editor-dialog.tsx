'use client';
import { FormFeedback } from './form-feedback';
import styles from './image-editor.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { ButtonContent } from './button';

import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useId, useRef, useState } from 'react';
import { Dialog } from './dialog';
import { Button } from './button';
import { Input } from './input';
import { Text } from './text';
import { Icon } from './icon';
import { cropGeometry } from '@/lib/images/crop';

export type ImageEditorDialogProps = {
  file: File;
  aspectRatio?: number;
  maxBytes?: number;
  onSave: (file: File) => void;
  onCancel: () => void;
};

export function ImageEditorDialog({
  file,
  aspectRatio = 1,
  maxBytes = 5 * 1024 * 1024,
  onSave,
  onCancel,
}: ImageEditorDialogProps) {
  const t = useTranslations();
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState(320);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [ratio, setRatio] = useState(aspectRatio);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const height = size / ratio;
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      if (img.naturalWidth * img.naturalHeight > 40_000_000) {
        setError('Görsel çözünürlüğü çok yüksek.');
        return;
      }
      setImage(img);
    };
    img.onerror = () => setError('Görsel okunamadı. Başka bir dosya seçin.');
    img.src = url;
    return () => {
      img.onload = null;
      img.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver((entries) => setSize(entries[0].contentRect.width));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  function paint(target: HTMLCanvasElement, pixelScale: number) {
    if (!image) return;
    const geometry = cropGeometry(
      image.naturalWidth,
      image.naturalHeight,
      rotation,
      size,
      height,
      zoom,
      offset.x,
      offset.y,
    );
    const context = target.getContext('2d');
    if (!context) throw new Error('Görsel düzenleyici başlatılamadı.');
    context.clearRect(0, 0, target.width, target.height);
    context.save();
    context.scale(pixelScale, pixelScale);
    context.translate(size / 2 + geometry.x, height / 2 + geometry.y);
    context.rotate((rotation * Math.PI) / 180);
    context.scale(geometry.scale, geometry.scale);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    context.restore();
  }
  useEffect(() => {
    if (!canvas.current || !image) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.current.width = Math.round(size * dpr);
    canvas.current.height = Math.round(height * dpr);
    const context = canvas.current.getContext('2d');
    if (!context) return;
    const g = cropGeometry(
      image.naturalWidth,
      image.naturalHeight,
      rotation,
      size,
      height,
      zoom,
      offset.x,
      offset.y,
    );
    context.clearRect(0, 0, canvas.current.width, canvas.current.height);
    context.save();
    context.scale(dpr, dpr);
    context.translate(size / 2 + g.x, height / 2 + g.y);
    context.rotate((rotation * Math.PI) / 180);
    context.scale(g.scale, g.scale);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    context.restore();
  }, [image, size, height, zoom, rotation, offset]);
  async function save() {
    if (!image) return;
    setBusy(true);
    setError('');
    try {
      const g = cropGeometry(
        image.naturalWidth,
        image.naturalHeight,
        rotation,
        size,
        height,
        zoom,
        offset.x,
        offset.y,
      );
      const output = document.createElement('canvas');
      const width = Math.max(1, Math.min(2048, Math.round(size / g.scale)));
      output.width = width;
      output.height = Math.max(1, Math.round(width / ratio));
      paint(output, width / size);
      let blob: Blob | null = null;
      for (const quality of [0.95, 0.85, 0.75, 0.65, 0.5]) {
        blob = await new Promise<Blob | null>((resolve) =>
          output.toBlob(resolve, 'image/webp', quality),
        );
        if (blob && blob.size <= maxBytes) break;
      }
      if (!blob || blob.size > maxBytes)
        throw new Error('Düzenlenen görsel boyut sınırını aşıyor. Daha yakın kırpın.');
      onSave(
        new File(
          [blob],
          `${file.name.replace(/\.[^.]+$/, '')}-kirpilmis.${blob.type === 'image/webp' ? 'webp' : 'png'}`,
          { type: blob.type },
        ),
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Görsel kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
      className={componentClasses(styles, 'image-editor-dialog')}
    >
      <header className={componentClasses(styles, 'image-editor-heading')}>
        <Text variant="heading" as="h2" id={`${id}-title`}>
          {t('Görseli düzenle')}
        </Text>
        <Text variant="description" id={`${id}-description`}>
          {t('Görseli sürükleyerek konumlandırın, yakınlaştırın ve kırpın.')}
        </Text>
      </header>
      <div
        ref={stage}
        className={componentClasses(styles, 'image-editor-stage')}
        style={{ aspectRatio: ratio }}
      >
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={t('Kırpma alanı. Ok tuşlarıyla görseli hareket ettirebilirsiniz.')}
          style={{ width: '100%', height: '100%' }}
          onPointerDown={(event) => {
            if (busy) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              offsetX: offset.x,
              offsetY: offset.y,
            };
          }}
          onPointerMove={(event) => {
            if (!drag.current || !image) return;
            const next = cropGeometry(
              image.naturalWidth,
              image.naturalHeight,
              rotation,
              size,
              height,
              zoom,
              drag.current.offsetX + event.clientX - drag.current.x,
              drag.current.offsetY + event.clientY - drag.current.y,
            );
            setOffset({ x: next.x, y: next.y });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={(event) => {
            if (busy || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
              return;
            event.preventDefault();
            setOffset((current) => ({
              x:
                current.x + (event.key === 'ArrowRight' ? 10 : event.key === 'ArrowLeft' ? -10 : 0),
              y: current.y + (event.key === 'ArrowDown' ? 10 : event.key === 'ArrowUp' ? -10 : 0),
            }));
          }}
        />
        <div className={componentClasses(styles, 'image-editor-grid')} aria-hidden="true" />
      </div>
      <div className={componentClasses(styles, 'image-editor-controls')}>
        <div className={componentClasses(styles, 'form-field')}>
          <Text as="label" htmlFor={`${id}-zoom`}>
            {t('Yakınlaştırma')}
          </Text>
          <Input
            id={`${id}-zoom`}
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            disabled={busy || !image}
            onChange={(event) => setZoom(Number(event.target.value))}
          />
        </div>
        <div className={componentClasses(styles, 'image-editor-tools')}>
          <Button
            variant="light"
            disabled={busy}
            onClick={() => {
              setRotation((current) => (current + 90) % 360);
              setOffset({ x: 0, y: 0 });
            }}
          >
            <ButtonContent>
              <Icon name="rotate" size={16} />
              {t('90° döndür')}
            </ButtonContent>
          </Button>
          <Button
            variant="light"
            disabled={busy}
            onClick={() => {
              setRatio((current) => (current === 1 ? 16 / 9 : 1));
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            <ButtonContent>
              <Icon name="crop" size={16} />
              {ratio === 1 ? t('Yatay kırp') : t('Kare kırp')}
            </ButtonContent>
          </Button>
          <Button
            variant="light"
            disabled={busy}
            onClick={() => {
              setZoom(1);
              setRotation(0);
              setOffset({ x: 0, y: 0 });
              setRatio(aspectRatio);
            }}
          >
            <ButtonContent>
              <Icon name="refresh" size={16} />
              {t('Sıfırla')}
            </ButtonContent>
          </Button>
        </div>
      </div>
      {error && <FormFeedback message={error} error />}
      <div className={componentClasses(styles, 'image-editor-actions')}>
        <Button disabled={busy} onClick={onCancel}>
          {t('Vazgeç')}
        </Button>
        <Button disabled={!image} loading={busy} onClick={save}>
          {t('Görseli kullan')}
        </Button>
      </div>
    </Dialog>
  );
}
