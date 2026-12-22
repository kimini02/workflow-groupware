import { useLocation } from 'react-router-dom';
import Flo from '@/components/assistant/Flo';
import { useFloPanelStore } from '@/store/floPanelStore';
import { cn } from '@/lib/cn';

// 플로 동그라미가 없는 화면: 홈(홈에는 브리핑이 있음)과 AI 비서 화면, 채팅
const HIDDEN = ['/home', '/assistant', '/chat'];

/** 오른쪽 아래 AI 동그라미(62px). 누르면 화면 속 AI 패널이 열립니다. */
export default function FloButton() {
  const { pathname } = useLocation();
  const open = useFloPanelStore((s) => s.open);
  const toggle = useFloPanelStore((s) => s.toggle);
  if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="AI 비서 열기"
      className={cn(
        'fixed bottom-7 right-7 z-20 flex h-[62px] w-[62px] items-center justify-center rounded-full bg-white shadow-[0_4px_16px_rgba(25,31,40,.16),0_0_0_1px_#e5e8eb]',
        open && 'hidden',
      )}
    >
      <Flo mood="calm" size={52} />
    </button>
  );
}
