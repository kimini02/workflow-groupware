import api, { unwrap } from './axios';

/**
 * 공지·게시판 (백엔드에 아직 없음 — 목업 서버가 같은 주소·모양으로 답합니다)
 * GET  /notices?category&q&page&size → { content: [{ id, category, pinned, title, author, createdAt, views, commentCount, hasAttachment, unread, newBadge }], page }
 *      category: 인사|총무|IT|일반 (비우면 전체), 글 제목의 굵은 글씨는 unread
 * GET  /notices/:id                  → { ...row, body: [문단], attachments: [{ name, size }], comments: [...], prev, next }
 * POST /notices/:id/comments { content, parentId? } → 댓글 한 건 { id, author, dept, createdAt, content, byAuthor, parentId }
 *      (comments 는 { …, parentId: 답글이면 윗댓글 id, 아니면 null } 의 평평한 목록, 답글은 한 단계만)
 * GET  /notices?board=free|team 은 게시판 글, mine=1 이면 내가 쓴 글(모든 게시판)
 * POST /notices { category, title, body, pinned, board } → 새 글 (board: notice|free|team, 기본 notice)
 * GET  /boards/news            → 홈 '회사 소식' [{ id, kind, title, date }]  (date: '12.05' 또는 'D-3')
 * GET  /boards/recent?kind           → 홈 '사내 게시판' 목록 [{ id, kind, title, date }]
 */
export const noticeApi = {
  list: (params) => unwrap(api.get('/notices', { params })),
  get: (id) => unwrap(api.get(`/notices/${id}`)),
  comment: (id, content, parentId) =>
    unwrap(api.post(`/notices/${id}/comments`, { content, ...(parentId ? { parentId } : {}) })),
  create: (body) => unwrap(api.post('/notices', body)),
  companyNews: () => unwrap(api.get('/boards/news')),
  recentBoard: (kind) => unwrap(api.get('/boards/recent', { params: { kind } })),
};
