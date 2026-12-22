import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { approvalDocumentApi } from '@/api/approval';
import { boardApi } from '@/api/project';
import { getErrorMessage } from '@/lib/errors';
import { leaveTitle } from '@/lib/approval';
import { toast } from '@/lib/toast';

const CHECK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12l5 5 9-10" />
  </svg>
);

/** 문장 안 **굵게** 와 [[빨간 굵게]] 만 살립니다(그 밖의 글자는 그대로 글자로만 보여 줍니다). */
export function Rich({ text }) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g);
  return parts.map((part, i) => {
    if (part.startsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith('[[')) return <b key={i} className="r">{part.slice(2, -2)}</b>;
    return part;
  });
}

/** 휴가자 같은 3칸 표 + '승인된 휴가 기준 · 09:12 조회' 줄 */
export function ResultTable({ table }) {
  return (
    <div className="ft">
      {table.rows.map((row, i) => (
        <div key={i}>
          <span className={row.me ? 'me' : ''}>{row.me ? `${row.name} (나)` : row.name}</span>
          <span>{row.kind}</span>
          <span>{row.period}</span>
        </div>
      ))}
    </div>
  );
}

/** 근거 줄: '승인된 휴가 기준 · 09:12 조회  캘린더에서 보기 ›' */
export function Source({ result }) {
  const { source, answeredAt, links = [] } = result;
  if (!source && links.length === 0) return null;
  return (
    <div className="src">
      {source && <span>{`${source}${answeredAt ? ` · ${answeredAt} 조회` : ''}`}</span>}
      {links.map((link) => (
        <Link key={link.path} to={link.path}>
          {link.label} ›
        </Link>
      ))}
    </div>
  );
}

/** 휴가 신청 초안 카드: 확인 체크를 해야 '결재 올리기'가 눌립니다. 올리는 건 사람이 누릅니다. */
export function LeaveDraftCard({ draft }) {
  const navigate = useNavigate();
  const [ok, setOk] = useState(true);
  const [state, setState] = useState('idle'); // idle | sending | done
  const [docId, setDocId] = useState(null);

  const submit = async () => {
    setState('sending');
    try {
      const { formCode, body } = draft.payload;
      const created = await approvalDocumentApi.createDraft({
        formCode,
        title: leaveTitle(body.leaveType, body.startDate, body.endDate),
        body: { ...body, handoverUserId: null, reason: body.reason || null },
        line: null,
      });
      await approvalDocumentApi.submit(created.id);
      setDocId(created.id);
      setState('done');
      toast.success('결재를 올렸어요.');
    } catch (error) {
      setState('idle');
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="card">
      <h4>
        {draft.title}
        {state !== 'done' && (
          <a
            href={draft.edit}
            onClick={(e) => {
              e.preventDefault();
              navigate(draft.edit);
            }}
          >
            고치기
          </a>
        )}
      </h4>
      <dl>
        {draft.rows.map(([label, value]) => (
          <div key={label} style={{ display: 'contents' }}>
            <dt>{label}</dt>
            <dd>{value ?? <em>비워 둠</em>}</dd>
          </div>
        ))}
      </dl>
      {state === 'done' ? (
        <div className="doneline">
          결재를 올렸어요. <Link to={`/approvals/${docId}`}>문서 보기 ›</Link>
        </div>
      ) : (
        <div className="ok">
          <span
            className={ok ? 'cb' : 'cb off'}
            role="checkbox"
            aria-checked={ok}
            tabIndex={0}
            onClick={() => setOk((v) => !v)}
            onKeyDown={(e) => e.key === ' ' && setOk((v) => !v)}
          >
            {ok && CHECK}
          </span>
          내용을 확인했어요
          <button type="button" disabled={!ok || state === 'sending'} onClick={submit}>
            결재 올리기
          </button>
        </div>
      )}
    </div>
  );
}

/** 이번 주 챙길 업무 목록 */
export function TaskList({ projectId, tasks }) {
  return (
    <div className="tl">
      {tasks.map((t) => (
        <Link key={t.key} to={`/projects/${projectId}/board?taskId=${t.id}`}>
          <i className="k2">{t.key}</i>
          <span>{t.title}</span>
          <em className={t.late ? 'late2' : ''}>{t.due}</em>
          <small>{t.who}</small>
        </Link>
      ))}
    </div>
  );
}

const shortDate = (d) => (d ? `${d.slice(5, 7)}/${d.slice(8, 10)}` : '마감');

/** 업무 쪼개기 초안: 체크한 것만 실제 업무로 만듭니다. */
export function SplitDraft({ split, members, onMade }) {
  const [items, setItems] = useState(split.items);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(-1);
  const count = items.filter((i) => i.checked && i.text.trim()).length;
  const set = (idx, change) => setItems((l) => l.map((it, k) => (k === idx ? { ...it, ...change } : it)));
  const nameOf = (id) => members.find((m) => m.id === Number(id))?.name;

  const make = async () => {
    setBusy(true);
    const made = [];
    try {
      for (const it of items.filter((i) => i.checked && i.text.trim())) {
        const t = await boardApi.createTask(split.projectId, {
          title: it.text.trim(),
          status: 'TODO',
          ...(it.assigneeId ? { assigneeIds: [Number(it.assigneeId)] } : {}),
          ...(it.due ? { endDate: it.due } : {}),
        });
        made.push({ id: t.id, key: t.key, title: t.title });
      }
      // 원래 업무 설명에 만든 업무 링크를 남깁니다.
      try {
        const parent = await boardApi.task(split.parentId);
        const links = made.map((m) => `${m.key} ${m.title}`).join('\n');
        await boardApi.updateTask(split.parentId, {
          content: `${parent.content ? `${parent.content}\n\n` : ''}AI가 나눈 업무\n${links}`,
        });
      } catch {
        /* 설명을 못 남겨도 업무는 이미 만들어졌습니다 */
      }
      window.dispatchEvent(new Event('workflow:tasks-changed'));
      onMade({ projectId: split.projectId, parentKey: split.parentKey, made });
    } catch (error) {
      toast.error(getErrorMessage(error));
      if (made.length) onMade({ projectId: split.projectId, parentKey: split.parentKey, made, partial: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="dt">
        {items.map((it, i) => (
          <div key={i} className={`dr${it.checked ? '' : ' off'}${editing === i ? ' ed' : ''}`}>
            <span
              className={it.checked ? 'cb' : 'cb0'}
              role="checkbox"
              aria-checked={it.checked}
              tabIndex={0}
              onClick={() => set(i, { checked: !it.checked })}
              onKeyDown={(e) => e.key === ' ' && set(i, { checked: !it.checked })}
            >
              {it.checked && CHECK}
            </span>
            <div className="f">
              <input
                value={it.text}
                aria-label="업무 이름"
                onFocus={() => setEditing(i)}
                onBlur={() => setEditing(-1)}
                onChange={(e) => set(i, { text: e.target.value })}
              />
            </div>
            <div className="m">
              <span>
                {nameOf(it.assigneeId) || '담당'} ▾
                <select
                  aria-label="담당"
                  value={it.assigneeId ?? ''}
                  onChange={(e) => set(i, { assigneeId: e.target.value ? Number(e.target.value) : null })}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                >
                  <option value="">담당 없음</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </span>
              <span className={it.checked && !it.due ? 'e' : ''}>
                {shortDate(it.due)} ▾
                <input
                  type="date"
                  aria-label="마감"
                  value={it.due || ''}
                  onChange={(e) => set(i, { due: e.target.value || null })}
                  onClick={(e) => e.currentTarget.showPicker?.()}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                />
              </span>
            </div>
          </div>
        ))}
      </div>
      <a
        className="add6"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setItems((l) => [...l, { text: '', assigneeId: null, due: null, checked: true }]);
          setEditing(items.length);
        }}
      >
        + 업무 추가
      </a>
      <div className="go6">
        <small>할 일 칸에 만들어요</small>
        <button type="button" disabled={!count || busy} onClick={make}>
          {count}개 만들기
        </button>
      </div>
    </>
  );
}

/** 만든 뒤: 번호 목록 + 보드에서 보기 / 되돌리기 */
export function MadeList({ made, onUndo }) {
  const navigate = useNavigate();
  const [undone, setUndone] = useState(false);
  const undo = async () => {
    try {
      for (const m of made.made) await boardApi.deleteTask(m.id);
      setUndone(true);
      window.dispatchEvent(new Event('workflow:tasks-changed'));
      onUndo?.();
    } catch (error) {
      if (error?.response?.status === 404) toast.info('되돌리기는 준비 중인 기능이에요. 보드에서 직접 지워 주세요.');
      else toast.error(getErrorMessage(error));
    }
  };
  if (undone) return <p className="sm2">되돌렸어요. 만든 업무 {made.made.length}개를 지웠어요.</p>;
  return (
    <>
      <div className="made">
        {made.made.map((m) => (
          <a
            key={m.id}
            href={`/projects/${made.projectId}/board?taskId=${m.id}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/projects/${made.projectId}/board?taskId=${m.id}`);
            }}
          >
            <i>{m.key}</i>
            {m.title}
          </a>
        ))}
      </div>
      <p className="sm2">
        {made.parentKey} 설명에 이 {made.made.length}개 링크를 남겼어요.
      </p>
      <div className="undo">
        <Link to={`/projects/${made.projectId}/board`}>보드에서 보기</Link>
        <button type="button" onClick={undo}>
          되돌리기
        </button>
      </div>
    </>
  );
}
