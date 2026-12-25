/**
 * V2-UI-02 목업: 조직도 · 채팅 (시안 ⑦-12 ~ 13b)
 * 요청·응답 모양은 src/api/orgChart.js, src/api/chat.js 의 주석을 봅니다.
 * 사람·부서는 목업 DB(디자인 장면 52명)를 그대로 읽습니다. 채팅 방·메시지는 시안 장면에 맞춘 시드입니다.
 */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function installOrgChat({ route, db, fail, created, userById, deptById, positionById }) {
  const notIn = () => new Set(db.notClockedIn || []);
  const posName = (u) => positionById(u.positionId)?.name || '';
  const isContract = (u) => Boolean(u.contract);
  // 로그인한 본인은 지금 접속 중이므로 출근한 것으로 봅니다.
  const present = (u, me) => u.status === 'ACTIVE' && (u.id === me?.id || !notIn().has(u.id));
  const initial = (name) => name.slice(0, 1);
  const activeUsers = () => db.users.filter((u) => u.status !== 'RETIRED');
  const memberView = (u, me) => ({
    id: u.id,
    name: u.name,
    position: posName(u),
    contract: isContract(u),
    me: u.id === me.id,
    present: present(u, me),
    email: u.email,
    hireDate: u.hireDate,
    ...(u.avatarUrl ? { avatarUrl: u.avatarUrl } : {}),
  });
  const rankOf = (u) => -(positionById(u.positionId)?.rankOrder || 0);
  const sortMembers = (a, b) => rankOf(a) - rankOf(b) || a.hireDate.localeCompare(b.hireDate);

  /* ───────── 조직도 ───────── */
  route('GET', '/org-chart', (ctx) => {
    const root = db.departments.find((d) => d.parentId === null);
    const kids = (id) => db.departments.filter((d) => d.parentId === id).sort((a, b) => a.sortOrder - b.sortOrder);
    const members = (id) => activeUsers().filter((u) => u.departmentId === id);
    const head = (d) => {
      const u = d.headUserId ? userById(d.headUserId) : null;
      return u ? { name: u.name, title: posName(u) } : null;
    };
    const total = (d) => members(d.id).length + kids(d.id).reduce((s, k) => s + total(k), 0);
    const tones = ['blue', 'teal', 'green'];
    const ceo = activeUsers().find((u) => posName(u) === '대표이사');
    return {
      company: { name: root.name, count: total(root) },
      ceo: ceo ? { ...memberView(ceo, ctx.user), title: '대표이사', email: ceo.email, hireDate: ceo.hireDate } : { id: null, name: userById(root.headUserId)?.name || '', title: '대표이사', present: true },
      divisions: kids(root.id).map((dv, i) => ({
        id: dv.id,
        name: dv.name,
        count: total(dv),
        head: head(dv),
        tone: tones[i % tones.length],
        teams: kids(dv.id).map((t) => ({
          id: t.id,
          name: t.name,
          count: members(t.id).length,
          head: head(t),
          mine: t.id === ctx.user.departmentId,
          members: members(t.id)
            .sort(sortMembers)
            .map((u) => memberView(u, ctx.user)),
        })),
      })),
    };
  });

  route('GET', '/org-chart/members/:id', (ctx) => {
    const u = userById(ctx.path.id) || fail(404, 'USER_NOT_FOUND', '구성원을 찾을 수 없습니다.');
    const dept = deptById(u.departmentId);
    const div = dept?.parentId ? deptById(dept.parentId) : null;
    const projects = (db.m4?.projects || [])
      .filter((p) => p && (p.leaderId === u.id || (p.memberIds || []).includes(u.id)))
      .map((p) => p.title || p.name);
    return {
      ...memberView(u, ctx.user),
      department: dept?.name || '',
      division: div?.name || '',
      email: u.email,
      hireDate: u.hireDate,
      projects: [...new Set(projects)].slice(0, 1),
    };
  });

  /* ───────── 채팅 ───────── */
  const E = (name) => db.users.find((u) => u.name === name);
  const T = (mine, who, text, time, extra = {}) => ({ mine, who, text, time, type: 'TEXT', ...extra });
  const rooms = [];
  let roomSeq = 1;
  let msgSeq = 1;
  const addRoom = (r) => {
    const room = { id: roomSeq++, msgs: [], ...r };
    room.msgs = room.msgs.map((m) => ({ id: msgSeq++, ...m }));
    rooms.push(room);
    return room;
  };

  const seedRooms = () => {
    if (!db.design) return;
    addRoom({
      kind: 'DM',
      with: '최희운',
      unread: 0,
      msgs: [
        T(false, '최희운', '태오 님, 22일 오후 반차 업무 인수자로 저 넣으셨죠?', '09:32'),
        T(true, '강태오', '네 맞아요! WF-17 배포 확인만 부탁드려요.', '09:34', { read: true }),
        { mine: true, who: '강태오', type: 'TASK', time: '09:34', read: true, task: { no: 'WF-17', status: '진행 중', title: '배포 체크리스트 점검', due: '12월 22일(화)', assignees: '강태오, 최희운', projectId: 1 } },
        T(false, '최희운', '체크리스트 파일은 어디 있어요?', '09:38'),
        { mine: true, who: '강태오', type: 'FILE', time: '09:40', read: true, file: { name: '배포_체크리스트.xlsx', size: '24KB', kind: 'XLSX' } },
        T(false, '최희운', '확인했어요. 22일 오후는 제가 볼게요.', '09:41'),
      ],
    });
    addRoom({ kind: 'TEAM', name: '플랫폼개발팀', tag: '7', unread: 5, lastDay: '오늘', msgs: [T(false, '박준서', '오늘 주간 회의 10시에 해요', '09:05')] });
    addRoom({ kind: 'PROJECT', name: '그룹웨어 고도화', tag: '프로젝트', unread: 4, lastDay: '어제', msgs: [T(false, '정민우', 'WF-14 검토 부탁드려요', '17:20')] });
    addRoom({ kind: 'DM', with: '박준서', unread: 2, lastDay: '어제', msgs: [T(false, '박준서', '회의 끝나고 잠깐 이야기해요', '16:10')] });
    addRoom({ kind: 'DM', with: '김하은', unread: 1, lastDay: '12/05', msgs: [T(false, '김하은', '연봉계약서 서명 부탁드려요', '14:22')] });
    addRoom({ kind: 'DM', with: '윤서아', unread: 0, lastDay: '12/04', msgs: [T(true, '윤서아', '넵 감사합니다!', '11:05')] });
  };
  seedRooms();

  const roomView = (r) => {
    const last = r.msgs[r.msgs.length - 1];
    const lastText = !last ? '' : last.type === 'FILE' ? `파일: ${last.file.name}` : last.type === 'TASK' ? `업무: ${last.task.no}` : last.text;
    const prefix = last && r.kind !== 'DM' && !last.mine ? `${last.who}: ` : '';
    let name = r.name;
    let tag = r.tag || '';
    let avatar = r.kind === 'TEAM' ? '팀' : r.kind === 'PROJECT' ? 'WF' : initial(name || '');
    if (r.kind === 'DM') {
      const u = E(r.with);
      name = r.with;
      tag = u ? (posName(u) === '팀장' || r.with === '박준서' ? '팀장' : r.with === '김하은' ? deptById(u.departmentId).name : posName(u)) : '';
      avatar = initial(name);
    }
    if (r.kind === 'GROUP') avatar = initial(name);
    return {
      id: r.id,
      kind: r.kind,
      name,
      tag,
      avatar,
      lastText: prefix + lastText,
      lastAt: r.lastDay && r.lastDay !== '오늘' ? r.lastDay : last?.time || '',
      unread: r.unread || 0,
      userId: r.kind === 'DM' ? E(r.with)?.id : undefined,
    };
  };

  route('GET', '/chat/rooms', (ctx) => {
    const q = (ctx.params.q || '').trim();
    const list = rooms
      .filter((r) => r.kind !== 'DM' || r.with !== ctx.user.name)
      .map((r) => roomView(r))
      .filter((r) => !q || r.name.includes(q) || r.lastText.includes(q));
    const unread = rooms.reduce((s, r) => s + (r.unread || 0), 0);
    return { unread, rooms: list };
  });

  const dayLabel = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`;

  route('GET', '/chat/rooms/:id', (ctx) => {
    const r = rooms.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'CHAT_ROOM_NOT_FOUND', '대화방을 찾을 수 없습니다.');
    const v = roomView(r);
    const u = r.kind === 'DM' ? E(r.with) : null;
    const days = [{ label: dayLabel(new Date()), messages: r.msgs.map((m) => ({ ...m, author: m.who, avatar: initial(m.who), read: Boolean(m.read) })) }];
    return {
      room: {
        id: r.id,
        kind: r.kind,
        name: v.name,
        tag: v.tag,
        subtitle: u ? `${posName(u)} · ${deptById(u.departmentId).name}` : r.kind === 'TEAM' ? `${db.users.filter((x) => x.departmentId === ctx.user.departmentId).length}명` : r.kind === 'PROJECT' ? '프로젝트 대화' : `${(r.memberIds || []).length + 1}명`,
        present: u ? present(u, ctx.user) : null,
      },
      days,
    };
  });

  route('POST', '/chat/rooms/:id/read', (ctx) => {
    const r = rooms.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'CHAT_ROOM_NOT_FOUND', '대화방을 찾을 수 없습니다.');
    r.unread = 0;
    return { ok: true };
  });

  route('POST', '/chat/rooms/:id/messages', (ctx) => {
    const r = rooms.find((x) => x.id === Number(ctx.path.id)) || fail(404, 'CHAT_ROOM_NOT_FOUND', '대화방을 찾을 수 없습니다.');
    const b = ctx.body || {};
    const base = { id: msgSeq++, mine: true, who: ctx.user.name, time: hm(new Date()), read: false };
    let msg;
    if (b.type === 'FILE') {
      if (!b.file?.name) fail(400, 'INVALID_INPUT_VALUE', '파일을 골라 주세요.');
      msg = { ...base, type: 'FILE', file: b.file };
    } else if (b.type === 'TASK') {
      const hit = String(b.taskNo || '').trim().toUpperCase().match(/^([A-Z]+)-(\d+)$/);
      const st = db.m4 || { projects: [], tasks: [] };
      const proj = hit && st.projects.find((x) => x.key === hit[1]);
      const t = proj && st.tasks.find((x) => x.projectId === proj.id && x.no === Number(hit[2]));
      if (!t) fail(404, 'TASK_NOT_FOUND', '그 번호의 업무를 찾을 수 없어요.');
      const LABEL = { TODO: '할 일', DOING: '진행 중', DONE: '완료' };
      const dd = t.endDate ? new Date(`${t.endDate}T00:00:00`) : null;
      msg = {
        ...base,
        type: 'TASK',
        task: {
          no: `${proj.key}-${t.no}`,
          status: LABEL[t.status] || t.status,
          title: t.title,
          due: dd ? `${dd.getMonth() + 1}월 ${dd.getDate()}일(${WD[dd.getDay()]})` : '마감 없음',
          assignees: t.assigneeIds.map((id) => userById(id)?.name).filter(Boolean).join(', '),
          projectId: proj.id,
        },
      };
    } else {
      const text = String(b.text || '').trim();
      if (!text) fail(400, 'INVALID_INPUT_VALUE', '메시지를 적어 주세요.');
      msg = { ...base, type: 'TEXT', text };
    }
    r.msgs.push(msg);
    r.lastDay = '오늘';
    // 사람이 있는 1:1 방이면 잠시 뒤 읽음 표시
    msg.read = r.kind === 'DM';
    return created({ ...msg, author: msg.who, avatar: initial(msg.who) });
  });

  route('GET', '/chat/people', (ctx) => {
    const q = (ctx.params.q || '').trim();
    const rootId = db.departments.find((d) => d.parentId === null)?.id;
    const depts = db.departments.filter((d) => db.users.some((u) => u.departmentId === d.id));
    return depts
      .map((d) => {
        const people = activeUsers()
          .filter((u) => u.departmentId === d.id && u.id !== ctx.user.id)
          .filter((u) => !q || u.name.includes(q) || d.name.includes(q))
          .sort(sortMembers)
          .map((u) => ({ id: u.id, name: u.name, position: posName(u), contract: isContract(u), present: present(u, ctx.user) }));
        return { departmentId: d.id, department: d.name, count: people.length, people, mine: d.id === ctx.user.departmentId };
      })
      .filter((g) => g.people.length)
      .sort((a, b) => Number(b.mine) - Number(a.mine) || Number(a.departmentId === rootId) - Number(b.departmentId === rootId));
  });

  route('POST', '/chat/rooms', (ctx) => {
    const ids = (ctx.body?.userIds || []).map(Number).filter((id) => id !== ctx.user.id);
    if (!ids.length) fail(400, 'INVALID_INPUT_VALUE', '대화할 사람을 골라 주세요.');
    if (ids.length === 1) {
      const u = userById(ids[0]) || fail(404, 'USER_NOT_FOUND', '구성원을 찾을 수 없습니다.');
      const old = rooms.find((r) => r.kind === 'DM' && r.with === u.name);
      if (old) return { id: old.id };
      return created({ id: addRoom({ kind: 'DM', with: u.name, unread: 0, msgs: [] }).id });
    }
    const names = ids.map((id) => userById(id)?.name).filter(Boolean);
    const name = String(ctx.body?.name || '').trim() || `${names.slice(0, 2).join(', ')} 외 ${Math.max(0, names.length - 2)}명`.replace(' 외 0명', '');
    return created({ id: addRoom({ kind: 'GROUP', name, tag: `${names.length + 1}`, memberIds: ids, unread: 0, msgs: [] }).id });
  });
}
