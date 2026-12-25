import Flo from '@/components/assistant/Flo';

/** 아직 만들지 않은 기능(또는 서버에 해당 API가 없을 때) 화면이 깨지지 않게 보여 주는 한 줄 */
export default function ComingSoon({ name, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-28 text-center ${className}`}>
      <Flo mood="sorry" size={72} />
      <p className="text-[15px] font-bold text-ink">{name ? `${name}, ` : ''}준비 중인 기능이에요</p>
      <p className="text-[13px] text-ink-4">곧 만나 볼 수 있게 준비하고 있어요.</p>
    </div>
  );
}
