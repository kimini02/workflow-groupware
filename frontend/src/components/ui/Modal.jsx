import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

const widths = { sm: 'max-w-[400px]', md: 'max-w-[500px]', lg: 'max-w-[520px]', xl: 'max-w-[640px]' };

export default function Modal({ open, onClose, title, description, size = 'md', footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[110px]">
      <div className="absolute inset-0 bg-[rgba(25,31,40,.42)]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn('relative w-full overflow-hidden rounded-[10px] bg-white shadow-[0_12px_40px_rgba(0,0,0,.2)]', widths[size])}
      >
        {title && (
          <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
            <div>
              <h2 className="text-[18px] font-extrabold text-[#191f28]">{title}</h2>
              {description && <p className="mt-1 text-[13px] text-gray-500">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label="닫기"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="max-h-[70vh] overflow-y-auto px-6 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 px-6 pb-5 pt-3">{footer}</div>
        )}
      </div>
    </div>
  );
}
