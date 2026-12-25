import Logo from './Logo';

/**
 * 로그인 전 화면 공통 레이아웃 (V2-UI-03 공통 상태)
 * 흰 배경 가운데에 너비 400px 카드: 로고 → 제목 → 입력 칸(P3) → 44px 주 버튼. 패스키 등 다른 로그인 수단은 두지 않습니다.
 */
export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6 py-12">
      <main className="w-full max-w-[400px]">
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>
        {title && (
          <div className="mb-7 text-center">
            <h1 className="text-[22px] font-extrabold tracking-tight text-[#191f28]">{title}</h1>
            {description && <p className="mt-2 text-[13.5px] text-[#6b7684]">{description}</p>}
          </div>
        )}
        {children}
        {footer && (
          <div className="mt-8 border-t border-[#eef0f3] pt-6 text-center text-[13px] leading-relaxed text-[#8b95a1]">
            {footer}
          </div>
        )}
      </main>
    </div>
  );
}

/** 하단 링크 묶음: 아이디 찾기 · 비밀번호 찾기 등 */
export function AuthLinks({ links }) {
  return (
    <div className="flex items-center justify-center gap-3">
      {links.map((link, i) => (
        <span key={link.label} className="flex items-center gap-3">
          {i > 0 && <span className="h-3 w-px bg-gray-200" />}
          <button type="button" onClick={link.onClick} className="text-gray-500 hover:text-gray-900">
            {link.label}
          </button>
        </span>
      ))}
    </div>
  );
}
