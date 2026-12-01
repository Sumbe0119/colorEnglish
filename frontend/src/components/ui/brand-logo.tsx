import Image from 'next/image';
import { cn } from '@/lib/utils';
import { SantaHat } from '@/components/seasonal/santa-hat';

/**
 * Брэндийн лого — icon + "ColorEnglish" текст. logo.png-ийн бичиг цагаан тул цайвар theme-д харагдахгүй;
 * текст нь token-оор будагдаж бараан/цайвар хоёуланд уншигдана.
 */
export function BrandLogo({
  size = 'md',
  className,
  priority,
  iconOnly = false,
}: {
  size?: 'sm' | 'md';
  className?: string;
  priority?: boolean;
  /** Зөвхөн icon (mobile header г.м.) */
  iconOnly?: boolean;
}) {
  const icon = size === 'sm' ? 28 : 36;
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="relative inline-flex shrink-0">
        <Image
          src="/logo/mobile-logo.png"
          alt=""
          width={icon}
          height={icon}
          priority={priority}
          className={size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-9 w-9 rounded-xl'}
        />
        <SantaHat />
      </span>
      {!iconOnly && (
        <span className={cn('font-display font-extrabold leading-none text-mist-50', size === 'sm' ? 'text-base' : 'text-lg')}>
          Color<span className="text-brand">English</span>
        </span>
      )}
    </span>
  );
}
