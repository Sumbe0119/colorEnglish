// frontend/src/components/admin/online-cover-field.tsx
// Online ангийн зураг сонгох, солих, хасах. Файлыг анги хадгалах үед л upload хийдэг тул
// болих дарахад серверт илүү зураг үлдэхгүй.
'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/store/toast-store';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  /** Хадгалагдсан зургийн холбоос */
  url: string;
  /** Шинээр сонгосон, хараахан upload хийгээгүй файл */
  file: File | null;
  disabled?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
};

export function OnlineCoverField({ url, file, disabled, onPick, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localUrl, setLocalUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setLocalUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setLocalUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  const preview = file ? localUrl : url || null;

  const handleFile = (picked: File | undefined) => {
    if (inputRef.current) inputRef.current.value = '';
    if (!picked) return;
    if (!TYPES.includes(picked.type)) {
      toast.error('Зөвхөн JPG, PNG, WebP, GIF зураг оруулна');
      return;
    }
    if (picked.size > MAX_BYTES) {
      toast.error('Зургийн хэмжээ 5MB-аас ихгүй байх ёстой');
      return;
    }
    onPick(picked);
  };

  return (
    <div role="group" aria-label="Ангийн зураг" className="space-y-1.5">
      <p className="text-sm font-bold text-mist-200" aria-hidden>
        Ангийн зураг
      </p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl border border-ink-600 bg-ink-800 sm:w-56">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Ангийн зураг" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-mist-500">
              <ImagePlus className="h-7 w-7" aria-hidden />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept={TYPES.join(',')}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" className="py-2.5" disabled={disabled} onClick={() => inputRef.current?.click()}>
              <ImagePlus className="h-4 w-4" aria-hidden /> {preview ? 'Зураг солих' : 'Зураг сонгох'}
            </Button>
            {preview && (
              <Button type="button" variant="secondary" className="py-2.5" disabled={disabled} onClick={onRemove}>
                <Trash2 className="h-4 w-4" aria-hidden /> Хасах
              </Button>
            )}
          </div>
          <p className="text-xs text-mist-400">JPG, PNG, WebP, GIF · 5MB хүртэл. Хадгалах дарахад зураг солигдоно.</p>
        </div>
      </div>
    </div>
  );
}
