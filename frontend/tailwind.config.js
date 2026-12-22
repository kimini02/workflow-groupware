import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // v2 화면 설계 값 (V2-UI-01). 기존 gray-*·blue-* 는 화면 안쪽이 아직 쓰므로 그대로 둡니다.
      colors: {
        brand: { DEFAULT: '#2456a0', strong: '#1d4f98', soft: '#eaf1fb' }, // 주 버튼·오늘 / 로고·선택 글자 / 선택 메뉴 바탕
        ink: { DEFAULT: '#191f28', 2: '#333d4b', 3: '#4e5968', 4: '#6b7684' }, // 본문 / 메뉴 / 보조 / 더 옅은 보조 (이보다 옅은 회색은 글자에 쓰지 않음)
        line: { DEFAULT: '#e5e8eb', soft: '#eef0f3' }, // 머리·왼쪽 메뉴 경계선 / 목록 줄 사이
        danger: '#e03a3e', // 늦음·반려·필독에만
        badge: '#f04452', // 아이콘 위 숫자 배지
      },
      fontFamily: {
        sans: ['"Pretendard Variable"', 'Pretendard', ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        // 드롭다운·모달처럼 화면 위에 뜨는 요소에만 사용
        overlay: '0 8px 24px -4px rgb(16 24 40 / 0.12), 0 2px 6px -2px rgb(16 24 40 / 0.06)',
      },
    },
  },
  plugins: [],
};
