/**
 * V2-UI-02 목업 서버: 백엔드에 아직 없는 기능(공지·게시판 …)을 같은 주소·모양으로 흉내 냅니다.
 * 기능이 늘 때마다 이 파일(또는 design/ 아래 파일)에 처리기를 추가합니다. 요청·응답 모양은 src/api/*.js 의 주석을 봅니다.
 */
import { createNotices, BOARD_RECENT } from './design/notices';

const pad = (n) => String(n).padStart(2, '0');
const nowIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
};

export function installM5({ route, db, fail, created, page, userById, deptById, positionById }) {
  route('GET', '/boards/news', () => [
    { id: 1, kind: '공지', title: '연말 정산 서류 제출 안내', date: '12.05' },
    { id: 2, kind: '설문', title: '사내 식당 메뉴 의견', date: 'D-3' },
    { id: 3, kind: '공지', title: '12월 24일 오후 반일 근무', date: '12.01' },
  ]);

  // AI 비서가 켜져 있는 서버처럼 답합니다(메뉴가 보이도록). 대화 응답은 G 묶음에서 채웁니다.
  route('GET', '/assistant/available', () => ({ available: true }));

  /* ───────── 공지·게시판 ───────── */
  const notices = createNotices();
  const rowOf = (p) => ({ ...p, newBadge: p.createdAt >= '2026-12-01T00:00:00' });

  route('GET', '/boards/recent', (ctx) => {
    const kind = ctx.params.kind;
    return BOARD_RECENT.filter((b) => !kind || b.filter === kind);
  });

  route('GET', '/notices', (ctx) => {
    const q = (ctx.params.q || '').trim();
    const category = ctx.params.category;
    const board = ctx.params.board || 'notice';
    const mine = ctx.params.mine === '1' || ctx.params.mine === 'true';
    const mineRe = (name) => new RegExp(`${name}$`);
    const rows = notices.posts
      .filter((p) => (mine ? mineRe(ctx.user.name).test(p.author) : (p.board || 'notice') === board))
      .filter((p) => board !== 'team' || mine || p.author.startsWith(deptById(ctx.user.departmentId)?.name || '\u0000'))
      .filter((p) => !category || category === '전체' || p.category === category || (category === '필독' && p.pinned))
      .filter((p) => !q || p.title.includes(q) || p.author.includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
      .map(rowOf);
    return page(rows, ctx.params);
  });

  route('GET', '/notices/:id', (ctx) => {
    const target = notices.posts.find((p) => p.id === Number(ctx.path.id));
    if (!target) fail(404, 'NOTICE_NOT_FOUND', '글을 찾을 수 없습니다.');
    const sorted = notices.posts
      .filter((p) => (p.board || 'notice') === (target.board || 'notice'))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const idx = sorted.indexOf(target);
    const post = sorted[idx];
    const wasUnread = post.unread;
    post.unread = false;
    const detail = notices.details[post.id] || { body: ['본문이 없는 글입니다.'], attachments: [], comments: [] };
    const brief = (p) => (p ? { id: p.id, title: p.title, createdAt: p.createdAt } : null);
    return {
      ...rowOf(post),
      unread: wasUnread,
      ...detail,
      attachments: [...detail.attachments],
      comments: detail.comments.map((c) => ({ ...c })),
      commentCount: detail.comments.length,
      // 이전 글 = 한 칸 오래된 글, 다음 글 = 한 칸 새 글
      prev: brief(sorted[idx + 1]),
      next: brief(sorted[idx - 1]),
    };
  });

  route('POST', '/notices/:id/comments', (ctx) => {
    const id = Number(ctx.path.id);
    const post = notices.posts.find((p) => p.id === id) || fail(404, 'NOTICE_NOT_FOUND', '글을 찾을 수 없습니다.');
    const content = String(ctx.body.content || '').trim();
    if (!content) fail(400, 'INVALID_INPUT_VALUE', '댓글 내용을 입력해 주세요.');
    const detail = (notices.details[id] ||= { body: ['본문이 없는 글입니다.'], attachments: [], comments: [] });
    const dept = deptById(ctx.user.departmentId);
    const parentId = ctx.body.parentId ? Number(ctx.body.parentId) : null;
    if (parentId && !detail.comments.some((c) => c.id === parentId && !c.parentId))
      fail(400, 'INVALID_INPUT_VALUE', '답글을 달 댓글을 찾을 수 없습니다.');
    const comment = {
      id: notices.seq.comment++,
      author: ctx.user.name,
      dept: dept?.name || '',
      createdAt: nowIso(),
      content,
      byAuthor: post.author.endsWith(ctx.user.name),
      parentId,
    };
    detail.comments.push(comment);
    post.commentCount = detail.comments.length;
    return created(comment);
  });

  route('POST', '/notices', (ctx) => {
    const { category = '일반', title = '', body = '', pinned = false, board = 'notice' } = ctx.body;
    if (!String(title).trim()) fail(400, 'INVALID_INPUT_VALUE', '제목을 입력해 주세요.');
    const dept = deptById(ctx.user.departmentId);
    const post = {
      id: notices.seq.post++,
      board,
      category: board === 'free' ? '자유' : board === 'team' ? '팀' : category,
      pinned: board === 'notice' && Boolean(pinned),
      title: String(title).trim(),
      author: `${dept?.name || ''} · ${ctx.user.name}`,
      createdAt: nowIso(),
      views: 0,
      commentCount: 0,
      hasAttachment: false,
      unread: false,
    };
    notices.posts.push(post);
    notices.details[post.id] = { body: String(body).split('\n'), attachments: [], comments: [] };
    return created(rowOf(post));
  });

  return { notices, userById, positionById, db };
}
