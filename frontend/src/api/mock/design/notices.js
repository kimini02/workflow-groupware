// 공지·게시판 목업 데이터 (시안 ⑦-5, ⑦-5b)
const D = (md, hm = '09:00') => `2026-${md.slice(0, 2)}-${md.slice(2)}T${hm}:00`;

const BASE = [
  [1, '인사', true, '2026년 연말정산 서류 제출 안내 (12/18까지)', '인사팀 · 김하은', '1205', '14:20', 241, 0, true],
  [2, 'IT', true, '사내 보안 점검에 따른 PC 보안 업데이트 설치 요청', 'IT지원팀', '1203', '10:00', 198, 0, true],
  [3, '인사', false, '12월 24일 오후 반일 근무 안내', '인사팀 · 김하은', '1201', '09:30', 312, 0, false],
  [
    4,
    '총무',
    false,
    '3층 소회의실 프로젝터 교체 공사 (12/9~12/10 이용 불가)',
    '총무팀 · 이도윤',
    '1130',
    '11:00',
    87,
    2,
    false,
  ],
  [5, '일반', false, '종무식 일정 및 장소 안내', '경영지원팀', '1128', '15:00', 156, 0, false],
  [
    6,
    'IT',
    false,
    '그룹웨어 정기 점검으로 12/13(일) 02:00~06:00 접속 불가',
    'IT지원팀 · 오세린',
    '1127',
    '17:10',
    133,
    0,
    false,
  ],
  [7, '인사', false, '2027년 연차 사용 계획 제출 요청', '인사팀 · 김하은', '1125', '10:20', 204, 5, false],
  [8, '총무', false, '사내 식당 메뉴 개편 안내 및 의견 받습니다', '총무팀 · 이도윤', '1120', '13:00', 289, 12, false],
  [9, '일반', false, '11월 우수사원 시상 결과', '경영지원팀', '1118', '16:30', 175, 8, false],
  [
    10,
    '인사',
    false,
    '건강검진 미수검자 최종 안내 (12/15 마감, 미수검 시 과태료 대상)',
    '인사팀 · 김하은',
    '1114',
    '09:10',
    221,
    0,
    false,
  ],
];

const CATS = ['인사', '총무', 'IT', '일반'];
const FILLER_TITLES = [
  '사무실 층별 청소 일정 안내',
  '복사기 교체 및 사용 방법 안내',
  '주차장 이용 규정 개정 안내',
  '법정 의무교육 수강 안내',
  '비품 신청 절차 변경 안내',
  '사내 동호회 모집',
  '사옥 엘리베이터 점검 안내',
];

export function createNotices() {
  const posts = BASE.map(([id, category, pinned, title, author, md, hm, views, commentCount, hasAttachment]) => ({
    id,
    category,
    pinned,
    title,
    author,
    createdAt: D(md, hm),
    views,
    commentCount,
    hasAttachment,
    // 시안에서 굵게 보이는 안 읽은 글
    unread: [1, 4, 6].includes(id),
  }));
  // 시안에는 '48건 중 1–10'이라 나머지 38건은 지난 글로 채웁니다.
  for (let i = 11; i <= 48; i += 1) {
    const day = Math.max(1, 28 - i);
    posts.push({
      id: i,
      category: CATS[i % CATS.length],
      pinned: false,
      title: FILLER_TITLES[i % FILLER_TITLES.length],
      author: i % 2 ? '총무팀 · 이도윤' : '경영지원팀',
      createdAt: D(`10${String(day).padStart(2, '0')}`),
      views: 60 + ((i * 37) % 200),
      commentCount: i % 4 === 0 ? 1 : 0,
      hasAttachment: false,
      unread: false,
    });
  }
  // 자유·팀 게시판 글 (board: 'free' | 'team'; 비어 있으면 공지사항)
  const BOARD_POSTS = [
    [
      101,
      'free',
      '점심 같이 드실 분 모아요 (판교역 근처 새로 생긴 칼국수집)',
      '영업1팀 · 정민우',
      '1206',
      '11:20',
      64,
      3,
    ],
    [102, 'free', '사내 풋살 동호회 12월 정기 모임 안내', '플랫폼개발팀 · 한도겸', '1204', '17:40', 92, 6],
    [103, 'free', '3층 탕비실 커피 머신 원두 바뀌었어요', '총무팀 · 이도윤', '1202', '09:50', 118, 9],
    [104, 'free', '이사 가면서 책상 서랍장 무료 나눔합니다', '플랫폼개발팀 · 윤서아', '1127', '18:05', 77, 2],
    [105, 'team', '12월 팀 회식 날짜 투표 (12/18 또는 12/22)', '플랫폼개발팀 · 박준서', '1205', '10:00', 41, 5],
    [106, 'team', '배포 후 점검 체크리스트 정리했습니다', '플랫폼개발팀 · 최희운', '1203', '16:15', 55, 1],
    [107, 'team', '이번 주 스프린트 회고 메모 공유', '플랫폼개발팀 · 강태오', '1201', '14:00', 38, 0],
    [108, 'team', '연말 휴가 사용 계획 미리 적어 주세요', '플랫폼개발팀 · 박준서', '1126', '09:30', 47, 4],
  ];
  BOARD_POSTS.forEach(([id, board, title, author, md, hm, views, commentCount]) =>
    posts.push({
      id,
      board,
      category: board === 'free' ? '자유' : '팀',
      pinned: false,
      title,
      author,
      createdAt: D(md, hm),
      views,
      commentCount,
      hasAttachment: false,
      unread: false,
    }),
  );
  const details = {
    1: {
      body: [
        '안녕하세요, 인사팀입니다.',
        '2026년 귀속 연말정산 서류 제출 일정을 안내드립니다.',
        '· 제출 기간: 12월 8일(화) ~ 12월 18일(금) 18:00',
        '· 제출 방법: 첨부한 신청서를 작성해 국세청 간소화 자료(PDF)와 함께 인사팀 메일로 보내 주세요.',
        '· 대상: 전 직원 (올해 중간 입사자는 이전 근무지 서류 포함)',
        '※ 기한이 지나 낸 서류는 이번 정산에 반영되지 않을 수 있습니다.',
        '문의: 인사팀 김하은 (내선 2140)',
      ],
      attachments: [
        { name: '2026_연말정산_신청서.hwp', size: '48KB' },
        { name: '연말정산_제출_체크리스트.pdf', size: '212KB' },
      ],
      comments: [
        {
          id: 1,
          author: '최희운',
          dept: '플랫폼개발팀',
          createdAt: D('1205', '15:02'),
          content: '올해 7월에 입사했는데 이전 회사 원천징수영수증도 같이 내면 되나요?',
          byAuthor: false,
        },
        {
          id: 2,
          author: '김하은',
          dept: '인사팀',
          createdAt: D('1205', '15:40'),
          content: '네, 이전 근무지 원천징수영수증도 함께 보내 주세요.',
          byAuthor: true,
          parentId: 1,
        },
        {
          id: 3,
          author: '정민우',
          dept: '영업1팀',
          createdAt: D('1206', '09:12'),
          content: '신청서가 hwp 파일만 있는데 워드 파일도 올려 주실 수 있을까요?',
          byAuthor: false,
        },
      ],
    },
  };
  return { posts, details, seq: { post: 200, comment: 4 } };
}

export const BOARD_RECENT = [
  { id: 101, kind: '공지', title: '플랫폼개발팀 주간 회의록 공유', date: '12.07', filter: 'NOTICE' },
  { id: 102, kind: '설문', title: '사내 개발환경 개선 의견 수렴', date: '12.04', filter: 'SURVEY' },
  { id: 103, kind: '자료', title: '2027년도 업무 계획서 양식', date: '12.02', filter: 'DOC' },
];
