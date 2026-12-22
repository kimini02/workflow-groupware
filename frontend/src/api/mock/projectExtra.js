/**
 * V2-UI-02 목업: 프로젝트 목록·로드맵·회의록·자료 (src/api/projectExtra.js 의 주소)
 * 디자인 시나리오에는 시안과 같은 데이터가, 기본 시나리오에는 업무에서 뽑은 로드맵과 빈 회의록·자료가 나옵니다.
 */
import { designRoadmap, designMeetings, designFiles } from './design/projectExtraData';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const weekdayOf = (date) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

export function installProjectExtra({ route, db, fail, created, userById, callRoute }) {
  const state = { meetings: {}, files: {}, seq: { meeting: 100 } };
  const nameId = {};
  db.users.forEach((u) => {
    nameId[u.name] = nameId[u.name] ?? u.id;
  });

  if (db.design) {
    const wf = () => db.m4.projects.find((p) => p.key === 'WF');
    // 프로젝트는 m4.seed 가 끝난 뒤에 생기므로 처음 요청 때 채웁니다.
    state.ensureDesign = () => {
      if (state.designReady || !wf()) return;
      state.designReady = true;
      const id = wf().id;
      const toId = (n) => nameId[n];
      state.meetings[id] = designMeetings(nameId).map((m) => ({
        ...m,
        todos: m.todos.map((t) => ({ ...t, assignee: t.who ? { id: toId(t.who), name: t.who } : t.assignee || null })),
        decisions: m.decisions.map((d) => (typeof d === 'string' ? { text: d } : d)),
      }));
      state.files[id] = designFiles();
      state.roadmap = designRoadmap(nameId);
      state.roadmapProject = id;
      // 파일 '붙인 곳' 링크의 프로젝트 번호를 실제 번호로
      state.files[id].files.forEach((f) => {
        if (f.source.to) f.source.to = f.source.to.replace('/projects/1/', `/projects/${id}/`);
      });
    };
  }
  const ensure = () => state.ensureDesign?.();

  // 회의록의 할 일 → 업무. 담당 팀장 권한으로 만들어 목업에서는 누가 눌러도 되게 합니다.
  const makeTask = (p, ctx, { title, assigneeId, dueDate }) => {
    const leader = userById(p.leaderId);
    const res = callRoute(
      'POST',
      `/projects/${p.id}/tasks`,
      { ...ctx, user: leader },
      {},
      { title, status: 'TODO', assigneeIds: assigneeId ? [assigneeId] : [], endDate: dueDate || undefined },
    );
    return { key: res?.key || '' };
  };

  const projectOf = (ctx) => {
    ensure();
    const id = Number(ctx.path.id);
    const p = db.m4.projects.find((x) => x.id === id) || fail(404, 'PROJECT_NOT_FOUND', '프로젝트를 찾을 수 없습니다.');
    return p;
  };
  const meetingsOf = (p) => (state.meetings[p.id] ||= []);
  const filesOf = (p) => (state.files[p.id] ||= { reports: [], files: [] });

  route('GET', '/projects/:id/summary', (ctx) => {
    const p = projectOf(ctx);
    const f = filesOf(p);
    return {
      meetingCount: meetingsOf(p).filter((m) => m.state === 'DONE').length,
      fileCount: f.reports.length + f.files.length,
    };
  });

  /* ───────── 로드맵 ───────── */
  route('GET', '/projects/:id/roadmap', (ctx) => {
    const p = projectOf(ctx);
    if (db.design && state.roadmapProject === p.id) return { ...state.roadmap, groups: state.roadmap.groups };
    // 기본: 업무 하나가 막대 하나 (마감까지 2주)
    const board = callRoute('GET', `/projects/${p.id}/board`, ctx);
    const tasks = board.columns.flatMap((c) => c.tasks);
    const add = (date, n) =>
      new Date(new Date(`${date}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
    return {
      start: p.startDate,
      end: p.endDate,
      groups: tasks.map((t, i) => ({
        id: i + 1,
        name: t.title,
        start: add(t.endDate, -14) < p.startDate ? p.startDate : add(t.endDate, -14),
        end: t.endDate,
        done: t.status === 'DONE' ? 1 : 0,
        total: 1,
        tone: t.status === 'DONE' ? 'gray' : t.overdueDays > 0 ? 'red' : 'blue',
        late: t.overdueDays || 0,
        assignees: t.assignees,
        tasks: [],
      })),
    };
  });

  /* ───────── 회의록 ───────── */
  const listRow = (m) => ({
    id: m.id,
    date: m.date,
    weekday: weekdayOf(m.date),
    title: m.title,
    state: m.state,
    hasAudio: Boolean(m.hasAudio),
    audioMinutes: m.audioMinutes || null,
    attendeeCount: m.attendees.length,
    todoCount: m.todos.length,
  });
  const detail = (m) => ({ ...m, todos: m.todos.map((t) => ({ ...t })) });
  const find = (p, mid) =>
    meetingsOf(p).find((m) => m.id === Number(mid)) || fail(404, 'MEETING_NOT_FOUND', '회의록을 찾을 수 없습니다.');

  route('GET', '/projects/:id/meetings', (ctx) =>
    [...meetingsOf(projectOf(ctx))].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).map(listRow),
  );
  route('GET', '/projects/:id/meetings/:mid', (ctx) => detail(find(projectOf(ctx), ctx.path.mid)));

  route('POST', '/projects/:id/meetings', (ctx) => {
    const p = projectOf(ctx);
    const { title, date, startTime, attendeeIds = [], source = 'MANUAL', fileName, fileSize, minutes } = ctx.body || {};
    if (!String(title || '').trim()) fail(400, 'INVALID_INPUT_VALUE', '회의 이름을 적어 주세요.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail(400, 'INVALID_INPUT_VALUE', '날짜를 골라 주세요.');
    const ai = source === 'AI';
    const m = {
      id: state.seq.meeting++,
      title: String(title).trim(),
      state: 'DRAFT',
      source: ai ? 'AI' : 'MANUAL',
      hasAudio: ai,
      audioMinutes: ai ? minutes || 30 : null,
      date,
      startTime: startTime || '10:00',
      endTime: null,
      place: '',
      attendees: attendeeIds.map((id) => ({ id, name: userById(id)?.name || '', absent: false })),
      summary: ai
        ? `${String(title).trim()}에서 이야기한 내용을 AI가 정리한 초안이에요. 고칠 곳을 눌러 바로 고쳐 주세요.`
        : '',
      decisions: ai ? [{ text: '정한 내용을 여기에 정리해요.', at: '03:10' }] : [],
      todos: ai
        ? [
            {
              id: 1,
              text: '다음 회의 일정 잡기',
              assignee: attendeeIds[0] ? { id: attendeeIds[0], name: userById(attendeeIds[0])?.name } : null,
              due: null,
              at: '20:40',
              checked: true,
            },
          ]
        : [],
      attachments: fileName ? [{ name: fileName, size: fileSize || '' }] : [],
    };
    meetingsOf(p).push(m);
    return created({ id: m.id });
  });

  route('PUT', '/projects/:id/meetings/:mid', (ctx) => {
    const p = projectOf(ctx);
    const m = find(p, ctx.path.mid);
    const { summary = '', decisions = [], todos = [] } = ctx.body || {};
    m.summary = summary;
    m.decisions = decisions.filter((d) => String(d.text || '').trim()).map((d) => ({ text: d.text.trim(), at: d.at }));
    m.todos = todos
      .filter((t) => String(t.text || '').trim())
      .map((t, i) => ({
        id: i + 1,
        text: t.text.trim(),
        assignee: t.assigneeId ? { id: t.assigneeId, name: userById(t.assigneeId)?.name } : null,
        due: t.due || null,
        taskKey: null,
        _make: Boolean(t.checked),
      }));
    // 체크한 할 일은 업무로 만들어 보드에 올립니다.
    m.todos.forEach((t) => {
      if (!t._make) return;
      const made2 = makeTask(p, ctx, { title: t.text, assigneeId: t.assignee?.id, dueDate: t.due });
      t.taskKey = made2.key;
    });
    m.todos.forEach((t) => delete t._make);
    m.state = 'DONE';
    m.confirmedBy = ctx.user.name;
    return detail(m);
  });

  route('DELETE', '/projects/:id/meetings/:mid', (ctx) => {
    const p = projectOf(ctx);
    find(p, ctx.path.mid);
    state.meetings[p.id] = meetingsOf(p).filter((m) => m.id !== Number(ctx.path.mid));
    return null;
  });

  route('POST', '/projects/:id/meetings/:mid/todos/:tid/task', (ctx) => {
    const p = projectOf(ctx);
    const m = find(p, ctx.path.mid);
    const t =
      m.todos.find((x) => x.id === Number(ctx.path.tid)) || fail(404, 'TODO_NOT_FOUND', '할 일을 찾을 수 없습니다.');
    if (t.taskKey) return { taskKey: t.taskKey };
    const made = makeTask(p, ctx, { title: t.text, assigneeId: t.assignee?.id, dueDate: t.due });
    t.taskKey = made.key;
    return { taskKey: made.key };
  });

  /* ───────── 자료 ───────── */
  route('GET', '/projects/:id/files', (ctx) => filesOf(projectOf(ctx)));
}
