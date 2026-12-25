import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { chatApi } from '@/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import NewChatModal from './NewChatModal';
import '@/pages/design/ToneChatNew.css';

const isMissing = (err) => err?.response?.status === 404 && !err?.response?.data?.code;

/** 채팅 (시안 ⑦-13): 왼쪽 방 목록, 오른쪽 대화, 아래 입력칸. 새 채팅은 팝업(⑦-13b). */
export default function ChatPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const sending = useRef(false);
  const bottom = useRef(null);
  const fileRef = useRef(null);
  const roomId = Number(params.get('room')) || null;
  const withUser = params.get('with');

  const loadList = useCallback(
    () =>
      chatApi
        .rooms({ q: q.trim() || undefined })
        .then((r) => {
          setList(r);
          setFailed('');
          return r;
        })
        .catch((err) => {
          if (isMissing(err)) setMissing(true);
          else setFailed(getErrorMessage(err));
        }),
    [q],
  );
  useEffect(() => {
    loadList();
  }, [loadList]);

  // ?with=사람 → 그 사람과의 1:1 방을 열거나 만들기
  useEffect(() => {
    if (!withUser) return;
    chatApi
      .create({ userIds: [Number(withUser)] })
      .then((r) => setParams({ room: r.id }, { replace: true }))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [withUser, setParams]);

  // 방을 아직 안 골랐으면 맨 위 방
  useEffect(() => {
    if (!roomId && !withUser && list?.rooms.length) setParams({ room: list.rooms[0].id }, { replace: true });
  }, [roomId, withUser, list, setParams]);

  useEffect(() => {
    if (!roomId) return undefined;
    let alive = true;
    setFind('');
    chatApi
      .room(roomId)
      .then((r) => {
        if (!alive) return;
        setThread(r);
        if (list?.rooms.find((x) => x.id === roomId)?.unread) {
          chatApi.read(roomId).then(loadList);
        }
      })
      .catch((err) => alive && toast.error(getErrorMessage(err)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [thread]);

  const rooms = useMemo(() => (list ? list.rooms.filter((r) => tab === 'all' || r.unread > 0) : []), [list, tab]);

  if (missing) return <ComingSoon name="채팅" />;
  if (failed && !list) return <EmptyState title={failed} />;
  if (!list) return <PageLoader />;

  const append = (msg) =>
    setThread((t) => {
      if (!t) return t;
      const days = t.days.map((d, i) => (i === t.days.length - 1 ? { ...d, messages: [...d.messages, msg] } : d));
      return { ...t, days };
    });

  const post = async (body) => {
    if (!roomId || sending.current) return false;
    sending.current = true;
    try {
      const msg = await chatApi.send(roomId, body);
      append(msg);
      loadList();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      sending.current = false;
    }
  };

  const submit = async () => {
    const v = text.trim();
    if (!v) return;
    setText('');
    if (!(await post({ type: 'TEXT', text: v }))) setText(v);
  };

  const attach = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const ext = (f.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 4);
    const size = f.size >= 1048576 ? `${(f.size / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(f.size / 1024))}KB`;
    post({ type: 'FILE', file: { name: f.name, size, kind: ext } });
  };

  const linkTask = () => {
    const no = window.prompt('연결할 업무 번호를 적어 주세요. (예: WF-17)', '');
    if (no) post({ type: 'TASK', taskNo: no.trim() });
  };

  const searchIn = () => {
    const v = window.prompt('대화에서 찾을 말을 적어 주세요. (비우면 전체 보기)', find);
    if (v !== null) setFind(v.trim());
  };

  const room = thread?.room;
  const match = (m) => !find || (m.text || m.file?.name || m.task?.title || '').includes(find);

  return (
    <div className="pg-ToneChatNew pg-root">
      <aside className="rm">
        <div className="rh">
          <h2>채팅</h2>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setNewOpen(true);
            }}
          >
            + 새 채팅
          </a>
        </div>
        <input className="rs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·대화 검색" aria-label="이름·대화 검색" />
        <div className="tb">
          <span className={tab === 'all' ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setTab('all')}>
            전체
          </span>
          <span className={tab === 'unread' ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setTab('unread')}>
            안 읽음 {list.unread}
          </span>
        </div>
        {!rooms.length && <p style={{ padding: '32px 20px', color: '#8b95a1', fontSize: 13.5 }}>{tab === 'unread' ? '안 읽은 대화가 없어요.' : '대화가 없어요.'}</p>}
        {rooms.map((r) => (
          <div
            key={r.id}
            className={`ro${r.id === roomId ? ' on' : ''}`}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onClick={() => setParams({ room: r.id })}
          >
            <span className={`pi${r.kind === 'TEAM' || r.kind === 'PROJECT' ? ' g' : ''}`}>{r.avatar}</span>
            <div>
              <b>
                {r.name}
                {r.tag && <small>{r.tag}</small>}
              </b>
              <p>{r.lastText}</p>
            </div>
            <div className="rt">
              {r.lastAt}
              {r.unread > 0 ? <em>{r.unread}</em> : <span style={{ height: '20px' }}></span>}
            </div>
          </div>
        ))}
      </aside>
      <section className="cv">
        {room ? (
          <>
            <div className="ch">
              <b>{room.name}</b>
              <span>{room.subtitle}</span>
              {room.present != null && (
                <span style={room.present ? undefined : { color: '#8b95a1' }}>
                  <i className="dot" style={room.present ? undefined : { background: '#c9d0d8' }}></i>
                  {room.present ? '근무 중' : '출근 전'}
                </span>
              )}
              <div className="lk">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.info('파일 모아보기는 준비 중이에요.');
                  }}
                >
                  파일
                </a>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    searchIn();
                  }}
                >
                  {find ? `대화 검색 · ${find}` : '대화 검색'}
                </a>
              </div>
            </div>
            <div className="ms">
              {thread.days.map((d) => (
                <div key={d.label} style={{ display: 'contents' }}>
                  {d.messages.length > 0 && <span className="dv">{d.label}</span>}
                  {d.messages.map((m, i) => {
                    if (!match(m)) return null;
                    const prev = d.messages[i - 1];
                    const first = !prev || prev.mine !== m.mine || prev.author !== m.author;
                    // 1:1 대화는 그날 상대가 처음 말할 때만 이름을, 여러 명 방은 말하는 사람이 바뀔 때마다 이름을 보여 줍니다.
                    const showName = room.kind === 'DM' ? !d.messages.slice(0, i).some((x) => !x.mine) : first;
                    return (
                      <div key={m.id} className={`m${m.mine ? ' me' : ''}`}>
                        {!m.mine && <span className="pi" style={first ? undefined : { visibility: 'hidden' }}>{m.avatar}</span>}
                        {m.mine ? (
                          <Body m={m} />
                        ) : (
                          <div>
                            {showName && <div className="nm">{m.author}</div>}
                            <Body m={m} />
                          </div>
                        )}
                        <span className="tm">
                          {m.mine && m.read && <i>읽음</i>}
                          {m.time}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div ref={bottom} />
            </div>
            <div className="ip">
              <textarea
                value={text}
                rows={1}
                placeholder="메시지 입력 · Enter로 보내기"
                aria-label="메시지 입력"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submit();
                  }
                }}
                style={{ display: 'block', width: '100%', border: 0, outline: 0, resize: 'none', font: 'inherit', fontSize: '14.5px', color: '#191f28', background: 'transparent', margin: '0 0 10px', padding: 0, lineHeight: 1.4, maxHeight: 120 }}
              />
              <div className="ia">
                <input ref={fileRef} type="file" hidden onChange={attach} />
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    fileRef.current?.click();
                  }}
                >
                  파일 첨부
                </a>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    linkTask();
                  }}
                >
                  업무 연결
                </a>
                <a
                  className="sn"
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  보내기
                </a>
              </div>
            </div>
          </>
        ) : (
          <div style={{ padding: 60, color: '#8b95a1' }}>왼쪽에서 대화를 골라 주세요.</div>
        )}
      </section>
      {newOpen && (
        <NewChatModal
          onClose={() => setNewOpen(false)}
          onCreated={(id) => {
            setNewOpen(false);
            loadList().then(() => navigate(`/chat?room=${id}`));
          }}
        />
      )}
    </div>
  );
}

function Body({ m }) {
  if (m.type === 'TASK')
    return (
      <div className="card">
        <small>
          업무 · {m.task.no} · {m.task.status}
        </small>
        <b>{m.task.title}</b>
        <p>
          마감 {m.task.due} · 담당 {m.task.assignees}
        </p>
        <Link to={m.task.projectId ? `/projects/${m.task.projectId}/board` : '/projects'}>업무 열기</Link>
      </div>
    );
  if (m.type === 'FILE')
    return (
      <div className="fl">
        <i>{m.file.kind}</i>
        <div>
          <b>{m.file.name}</b>
          <small>{m.file.size}</small>
        </div>
      </div>
    );
  return <div className="bb">{m.text}</div>;
}
