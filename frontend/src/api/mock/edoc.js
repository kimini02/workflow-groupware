/**
 * V2-UI-02 목업: 전자문서 (보낸 문서·받은 문서 서명·문서 보내기·완료 문서 보관)
 * 요청·응답 모양은 src/api/edoc.js 의 주석을 봅니다. 사람·날짜는 시안(⑦-11 ~ 11e) 장면에 맞춥니다.
 */
const today = () => new Date().toLocaleDateString('sv-SE');
const dayDiff = (date) => Math.round((new Date(`${date}T00:00:00Z`) - new Date(`${today()}T00:00:00Z`)) / 86400000);
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const md = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;

const NAMES = [
  '강태오',
  '정민우',
  '윤서아',
  '한도겸',
  '이서진',
  '박지안',
  '최하윤',
  '문서윤',
  '오다온',
  '장은채',
  '신유찬',
  '권나연',
  '송태민',
  '임도현',
  '배서우',
  '황보람',
];
const DEPTS = ['플랫폼개발팀', '플랫폼개발팀', '디자인팀', '영업팀', '경영지원팀', '디자인팀', '영업팀', '인사팀'];

export function installEdoc({ route, fail, created, userById, deptById }) {
  const sent = [
    {
      id: 1,
      title: '2027년 연봉계약서',
      sub: '전 직원 52명 · 이름·부서·연봉 자동 입력',
      sentDate: '2026-12-01',
      due: '2026-12-11',
      signed: 38,
      total: 52,
      status: 'ACTIVE',
      lastRemind: '12/04',
    },
    {
      id: 2,
      title: '보안서약서',
      sub: '12월 입사자 2명',
      sentDate: '2026-12-04',
      due: '2026-12-09',
      signed: 1,
      total: 2,
      status: 'ACTIVE',
      lastRemind: null,
    },
    {
      id: 3,
      title: '개인정보 수집·이용 동의서',
      sub: '전 직원 52명',
      sentDate: '2026-11-24',
      due: '2026-12-05',
      signed: 50,
      total: 52,
      status: 'ACTIVE',
      lastRemind: '12/04',
    },
    {
      id: 4,
      title: '재택근무 운영 동의서',
      sub: '플랫폼개발팀 6명',
      sentDate: '2026-12-07',
      due: '2026-12-14',
      signed: 0,
      total: 6,
      status: 'ACTIVE',
      lastRemind: null,
    },
    {
      id: 5,
      title: '2027년 근로계약서 (계약직)',
      sub: '계약직 4명',
      scheduledAt: '2026-12-15T09:00',
      due: '2026-12-22',
      signed: 0,
      total: 4,
      status: 'SCHEDULED',
    },
    {
      id: 6,
      title: '2026년 연봉계약서',
      sub: '전 직원 51명',
      sentDate: '2025-12-01',
      due: '2025-12-12',
      signed: 51,
      total: 51,
      status: 'DONE',
    },
    {
      id: 7,
      title: '2026년 개인정보 동의서',
      sub: '전 직원 51명',
      sentDate: '2025-11-20',
      due: '2025-12-01',
      signed: 51,
      total: 51,
      status: 'DONE',
    },
    {
      id: 8,
      title: '비밀유지서약서',
      sub: '신규 입사자 3명',
      sentDate: '2026-09-01',
      due: '2026-09-08',
      signed: 3,
      total: 3,
      status: 'RECALLED',
    },
  ];
  // 시안의 탭 숫자(완료 12·회수 1)에 맞춰 지난 문서를 더 채웁니다.
  for (let i = 0; i < 10; i += 1)
    sent.push({
      id: 20 + i,
      title: `${2026 - ((i % 2) + 0)}년 ${['정보보호 서약서', '복무 규정 확인서', '재택근무 동의서', '보안교육 확인서'][i % 4]}`,
      sub: '전 직원',
      sentDate: `2026-0${(i % 8) + 1}-10`,
      due: `2026-0${(i % 8) + 1}-20`,
      signed: 52,
      total: 52,
      status: 'DONE',
    });

  const countOf = (status) => sent.filter((d) => d.status === status).length;
  const COUNTS_OFFSET = { DONE: 12 - countOf('DONE'), RECALLED: 1 - countOf('RECALLED') };
  const rowOf = (d) => ({
    id: d.id,
    title: d.title,
    sub: d.sub,
    sentDate: d.sentDate || null,
    due: d.due,
    daysLeft: d.due ? dayDiff(d.due) : null,
    signed: d.signed,
    total: d.total,
    remaining: d.total - d.signed,
    ...(d.scheduledAt ? { scheduledAt: d.scheduledAt } : {}),
  });

  route('GET', '/edocs/sent', (ctx) => {
    const status = ctx.params.status || 'ACTIVE';
    const q = (ctx.params.q || '').trim();
    const items = sent.filter((d) => d.status === status).filter((d) => !q || d.title.includes(q));
    // 시안의 '완료 12·회수 1' 숫자는 표시용으로 지난 문서 수를 맞춰 줍니다.
    const counts = {
      ACTIVE: countOf('ACTIVE'),
      SCHEDULED: countOf('SCHEDULED'),
      DONE: countOf('DONE') + Math.max(0, COUNTS_OFFSET.DONE),
      RECALLED: countOf('RECALLED') + Math.max(0, COUNTS_OFFSET.RECALLED),
    };
    return { counts, items: items.map(rowOf) };
  });

  const unsignedOf = (d) => {
    const left = d.total - d.signed;
    const base =
      d.id === 1
        ? [
            ['강태오', '플랫폼개발팀', '12/05'],
            ['정민우', '플랫폼개발팀', null],
            ['윤서아', '디자인팀', '12/03'],
            ['한도겸', '영업팀', null],
            ['이서진', '경영지원팀', null],
          ]
        : [];
    const rest = Array.from({ length: Math.max(0, left - base.length) }, (_, i) => [
      NAMES[(i + 5) % NAMES.length],
      DEPTS[(i + 3) % DEPTS.length],
      i % 3 === 0 ? '12/04' : null,
    ]);
    return [...base, ...rest].slice(0, left).map(([name, dept, readAt]) => ({ name, dept, readAt }));
  };

  route('GET', '/edocs/sent/:id', (ctx) => {
    const d = sent.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '문서를 찾을 수 없습니다.');
    const unsigned = unsignedOf(d);
    const read = unsigned.filter((u) => u.readAt).length;
    return {
      id: d.id,
      title: d.title,
      sentDate: d.sentDate || null,
      due: d.due,
      scheduledAt: d.scheduledAt || null,
      signed: d.signed,
      total: d.total,
      unread: unsigned.length - read,
      readNotSigned: read,
      lastRemind: d.lastRemind || null,
      unsigned,
    };
  });

  route('POST', '/edocs/sent/:id/remind', (ctx) => {
    const d = sent.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '문서를 찾을 수 없습니다.');
    d.lastRemind = md(today());
    return { count: d.total - d.signed };
  });

  route('POST', '/edocs/sent/:id/recall', (ctx) => {
    const d = sent.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '문서를 찾을 수 없습니다.');
    d.status = 'RECALLED';
    return { ok: true };
  });

  /* ───────── 받은 문서 (내가 서명할 것) ───────── */
  const received = [
    {
      id: 1,
      title: '2027년 연봉계약서',
      from: '인사팀 김하은',
      sentDate: '2026-12-01',
      due: '2026-12-11',
      status: 'PENDING',
      readAt: '12/05',
    },
    {
      id: 3,
      title: '개인정보 수집·이용 동의서',
      from: '인사팀 김하은',
      sentDate: '2026-11-24',
      due: '2026-12-05',
      status: 'PENDING',
      readAt: '11/25',
    },
  ];
  const recvRow = (r) => ({
    id: r.id,
    title: r.title,
    from: r.from,
    sentDate: r.sentDate,
    due: r.due,
    daysLeft: dayDiff(r.due),
    status: r.status,
  });
  const myDocs = (ctx) => (ctx.user.name === '강태오' ? received : []);

  route('GET', '/edocs/inbox', (ctx) => myDocs(ctx).map(recvRow));

  /* ───────── 인사 문서 양식 (인사팀이 문서를 보낼 때 쓰는 틀) ───────── */
  const templates = [
    {
      id: 1,
      name: '연봉계약서',
      desc: '해마다 연봉 협상 뒤 전 직원에게 보내는 계약서',
      pages: 2,
      usedCount: 6,
      updatedAt: '2026-11-20',
      fields: ['성명', '사번', '부서·직급', '기본급', '연장근로 수당', '합계'],
      note: '기본급·수당은 직원마다 다르게 채워요.',
    },
    {
      id: 2,
      name: '개인정보 수집·이용 동의서',
      desc: '수집 항목과 보관 기간을 안내하고 동의를 받아요',
      pages: 1,
      usedCount: 4,
      updatedAt: '2026-09-02',
      fields: ['성명', '사번', '동의 여부'],
      note: '',
    },
    {
      id: 3,
      name: '근로계약서',
      desc: '신규 입사자에게 보내는 표준 계약서',
      pages: 3,
      usedCount: 12,
      updatedAt: '2026-07-14',
      fields: ['성명', '사번', '입사일', '부서·직급', '기본급'],
      note: '입사일은 인사 정보에서 가져와요.',
    },
    {
      id: 4,
      name: '비밀유지서약서',
      desc: '입사·퇴사 때 받는 비밀 유지 서약',
      pages: 1,
      usedCount: 9,
      updatedAt: '2026-05-30',
      fields: ['성명', '사번', '서명일'],
      note: '',
    },
    {
      id: 5,
      name: '재택근무 동의서',
      desc: '재택근무 규정을 안내하고 동의를 받아요',
      pages: 2,
      usedCount: 3,
      updatedAt: '2026-03-18',
      fields: ['성명', '부서', '재택 요일'],
      note: '',
    },
    {
      id: 6,
      name: '보안교육 확인서',
      desc: '정기 보안교육을 들은 뒤 받는 확인서',
      pages: 1,
      usedCount: 5,
      updatedAt: '2026-02-09',
      fields: ['성명', '사번', '수강일'],
      note: '',
    },
  ];
  route('GET', '/edocs/templates', (ctx) => {
    const q = (ctx.params.q || '').trim();
    return templates
      .filter((t) => !q || t.name.includes(q))
      .map((t) => ({
        id: t.id,
        name: t.name,
        desc: t.desc,
        pages: t.pages,
        usedCount: t.usedCount,
        updatedAt: t.updatedAt,
        fieldCount: t.fields.length,
      }));
  });
  route(
    'GET',
    '/edocs/templates/:id',
    (ctx) =>
      templates.find((t) => t.id === Number(ctx.path.id)) ||
      fail(404, 'EDOC_TEMPLATE_NOT_FOUND', '양식을 찾을 수 없습니다.'),
  );

  route('GET', '/edocs/received/:id', (ctx) => {
    const r =
      myDocs(ctx).find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '문서를 찾을 수 없습니다.');
    const u = ctx.user;
    const dept = deptById(u.departmentId)?.name || '';
    return {
      ...recvRow(r),
      file: {
        name: r.id === 1 ? '2027_연봉계약서_플로우랩.hwp' : '개인정보_수집이용_동의서.hwp',
        kind: 'HWP',
        pages: 2,
      },
      read: { done: true, text: `2쪽 모두 열어 봄 · ${r.readAt}` },
      values: {
        name: u.name,
        empNo: 'FL-2024-031',
        dept,
        position: '사원',
        base: '38,400,000원',
        overtime: '3,600,000원',
        total: '42,000,000원',
      },
      signedAt: r.signedAt || null,
    };
  });

  route('POST', '/edocs/received/:id/sign', (ctx) => {
    const r =
      myDocs(ctx).find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '문서를 찾을 수 없습니다.');
    if (!ctx.body.agreed) fail(400, 'INVALID_INPUT_VALUE', '내용 확인에 동의해 주세요.');
    if (!ctx.body.signature) fail(400, 'INVALID_INPUT_VALUE', '서명을 그려 주세요.');
    if (r.status === 'SIGNED') fail(409, 'EDOC_ALREADY_SIGNED', '이미 서명한 문서예요.');
    r.status = 'SIGNED';
    r.signedAt = new Date().toISOString();
    const d = sent.find((x) => x.id === r.id);
    if (d) d.signed += 1;
    return { ok: true, signedAt: r.signedAt };
  });

  /* ───────── 문서 보내기 ───────── */
  route('GET', '/edocs/send/draft', () => ({
    title: '2027년 근로계약서 (계약직)',
    file: { name: '2027_근로계약서_계약직.hwp', kind: 'HWP', pages: 1, size: '48KB' },
    fields: [
      { n: 1, label: '성명', source: '이름', hint: '인사 정보' },
      { n: 2, label: '사원번호', source: '사원번호', hint: '인사 정보' },
      { n: 3, label: '소속', source: '부서', hint: '인사 정보' },
      { n: 4, label: '계약기간', source: '2027.01.01 ~ 2027.06.30', hint: '모두 같게' },
      {
        n: 5,
        label: '월 기본급',
        source: null,
        hint: '인사 정보 · 엑셀 · 모두 같게',
        ask: '"금액" 옆 빈칸이에요. 어디서 가져올지 정해 주세요.',
      },
      { n: 6, label: '서명 칸', source: '을 서명란', hint: '받는 사람' },
    ],
    payOptions: [
      { key: 'HR', label: '인사 정보', hint: '사람마다 인사 정보 값' },
      { key: 'EXCEL', label: '엑셀로 올리기', hint: '사람마다 엑셀 값' },
      { key: 'SAME', label: '모두 같게', hint: '모두 같은 금액' },
    ],
    rule: '고용 형태 · 계약직',
    people: [
      { name: '오지훈', dept: '플랫폼개발팀', empNo: 'FL-2025-044', pay: 2900000 },
      { name: '배소율', dept: '디자인팀', empNo: 'FL-2025-051', pay: 2700000 },
      { name: '서다인', dept: '경영지원팀', empNo: 'FL-2025-057', pay: 2800000 },
      { name: '남궁현', dept: '영업팀', empNo: 'FL-2025-062', pay: null },
    ],
    sendAt: '2026-12-15T09:00',
    dueAt: '2026-12-22',
  }));

  route('POST', '/edocs/send', (ctx) => {
    const b = ctx.body || {};
    if (!b.payMode) fail(400, 'INVALID_INPUT_VALUE', '월 기본급을 어디서 가져올지 정해 주세요.');
    const id = Math.max(...sent.map((d) => d.id)) + 1;
    const later = b.mode !== 'NOW';
    sent.push({
      id,
      title: '2027년 근로계약서 (계약직)',
      sub: '계약직 4명',
      ...(later ? { scheduledAt: b.sendAt } : { sentDate: today(), lastRemind: null }),
      due: b.dueAt,
      signed: 0,
      total: 4,
      status: later ? 'SCHEDULED' : 'ACTIVE',
    });
    return created({ id });
  });

  /* ───────── 완료 문서 보관 ───────── */
  const ROWS = [
    ['강태오', '플랫폼개발팀', '2025-12-03T09:46'],
    ['정민우', '플랫폼개발팀', '2025-12-04T14:20'],
    ['윤서아', '플랫폼개발팀', '2025-12-02T11:05'],
    ['한도겸', '플랫폼개발팀', '2025-12-08T17:52'],
    ['최희운', '플랫폼개발팀', '2025-12-01T16:31'],
    ['박준서', '플랫폼개발팀', '2025-12-01T10:40'],
    ['이서진', '디자인팀', '2025-12-05T09:12'],
    ['김하은', '인사팀', '2025-12-01T10:15'],
  ];
  const archiveRows = [
    ...ROWS,
    ...Array.from({ length: 43 }, (_, i) => [
      `${['김', '이', '박', '최', '정', '조', '한'][i % 7]}${['민준', '서윤', '지호', '하린', '도윤', '수아', '예준'][(i * 3) % 7]}`,
      DEPTS[i % DEPTS.length],
      `2025-12-${String((i % 9) + 1).padStart(2, '0')}T${String(9 + (i % 8)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
    ]),
  ].map(([name, dept, signedAt], i) => ({ id: i + 1, name, dept, signedAt }));

  route('GET', '/edocs/archive', (ctx) => {
    const size = Math.max(1, Number(ctx.params.size) || 8);
    const number = Math.max(0, Number(ctx.params.page) || 0);
    const dept = ctx.params.dept;
    const q = (ctx.params.q || '').trim();
    const list = archiveRows.filter((r) => (!dept || r.dept === dept) && (!q || r.name.includes(q)));
    return {
      docs: [
        { id: 6, title: '2026년 연봉계약서', count: 51 },
        { id: 7, title: '2026년 개인정보 동의서', count: 51 },
      ],
      depts: [...new Set(archiveRows.map((r) => r.dept))],
      rows: list.slice(number * size, number * size + size),
      total: list.length,
      page: { number, totalPages: Math.max(1, Math.ceil(list.length / size)) },
      retainUntil: '2029년 12월 31일',
    };
  });

  route('GET', '/edocs/archive/:id', (ctx) => {
    const r =
      archiveRows.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'EDOC_NOT_FOUND', '기록을 찾을 수 없습니다.');
    const d = new Date(r.signedAt);
    const t = (m) => {
      const x = new Date(d.getTime() - m * 60000);
      return `${String(x.getMonth() + 1).padStart(2, '0')}.${String(x.getDate()).padStart(2, '0')} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
    };
    return {
      docTitle: '2026년 연봉계약서',
      name: r.name,
      dept: r.dept,
      log: [
        { at: '12.01 10:02', text: '김하은이 보냄', sub: `${r.name}에게 알림이 갔어요` },
        { at: t(5), text: `${r.name}가 처음 열어 봄` },
        { at: t(2), text: '2쪽 끝까지 읽음' },
        { at: t(0), text: `${r.name}가 서명함`, sub: 'PDF를 만들고 잠갔어요', key: true },
      ],
      viewers: [
        { at: '2026.03.10', text: '김하은 · PDF 받음' },
        { at: '2026.11.20', text: `${r.name} · 받은 문서에서 열어 봄` },
      ],
    };
  });

  return { userById, WD };
}
