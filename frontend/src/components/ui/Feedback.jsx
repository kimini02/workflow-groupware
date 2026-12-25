import { useToastStore } from '@/lib/toast';
import { useConfirmStore } from '@/lib/confirm';
import Modal from './Modal';
import Button from './Button';

/** 앱 루트에 한 번 배치 — 화면 아래 가운데, 바탕 #191f28 · 흰 글 13.5px · 둥근 6px (2.5초 뒤 사라짐) */
export function Toaster() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div className="pointer-events-none fixed bottom-8 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          onClick={() => dismiss(t.id)}
          className="pointer-events-auto max-w-[480px] rounded-md bg-[#191f28] px-4 py-3 text-[13.5px] text-white shadow-[0_4px_16px_rgba(25,31,40,.24)]"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

/** 앱 루트에 한 번 배치 */
export function ConfirmDialog() {
  const { request, close } = useConfirmStore();
  if (!request) return null;

  const danger = request.tone === 'danger';

  return (
    <Modal
      open
      size="sm"
      onClose={() => close(false)}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            {request.cancelText || '취소'}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
            {request.confirmText || '확인'}
          </Button>
        </>
      }
    >
      <div className="pt-2">
        <h2 className="text-[18px] font-extrabold text-[#191f28]">{request.title}</h2>
        {request.description && <p className="mt-1.5 text-[13.5px] text-[#6b7684]">{request.description}</p>}
      </div>
    </Modal>
  );
}
