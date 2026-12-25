import { useEffect, useMemo, useState } from 'react';
import { chatApi } from '@/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';

/** 새 채팅 팝업 (시안 ⑦-13b): 부서별로 사람을 고르고, 한 명이면 1:1 · 둘 이상이면 단체 방 */
export default function NewChatModal({ onClose, onCreated }) {
  const [groups, setGroups] = useState(null);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState([]);
  const [closed, setClosed] = useState({});
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    chatApi
      .people({ q: q.trim() || undefined })
      .then((r) => alive && setGroups(r))
      .catch((err) => alive && toast.error(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [q]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const byId = useMemo(() => Object.fromEntries((groups || []).flatMap((g) => g.people.map((p) => [p.id, p]))), [groups]);
  const [known, setKnown] = useState({});
  useEffect(() => setKnown((k) => ({ ...k, ...byId })), [byId]);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const toggleGroup = (g) => {
    const ids = g.people.map((p) => p.id);
    const all = ids.every((id) => picked.includes(id));
    setPicked((p) => (all ? p.filter((id) => !ids.includes(id)) : [...new Set([...p, ...ids])]));
  };

  const create = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    try {
      const r = await chatApi.create({ userIds: picked, name: name.trim() || undefined });
      onCreated(r.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <div className="dim" onClick={onClose}></div>
      <div className="md" role="dialog" aria-modal="true" aria-label="새 채팅">
        <div className="mh">
          <h3>새 채팅</h3>
          <a
            href="#"
            aria-label="닫기"
            onClick={(e) => {
              e.preventDefault();
              onClose();
            }}
          >
            ✕
          </a>
        </div>
        <div className="sel">
          {picked.map((id) => (
            <span className="ch2" key={id}>
              {known[id]?.name}
              <i role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => toggle(id)}>
                ✕
              </i>
            </span>
          ))}
        </div>
        <input className="ms2" value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·부서 검색" aria-label="이름·부서 검색" />
        <div className="ls">
          {!groups && <p style={{ padding: 20, color: '#8b95a1' }}>불러오는 중…</p>}
          {groups?.map((g) => {
            const ids = g.people.map((p) => p.id);
            const n = ids.filter((id) => picked.includes(id)).length;
            const open = q ? true : closed[g.departmentId] === undefined ? g.mine : !closed[g.departmentId];
            return (
              <div key={g.departmentId} style={{ display: 'contents' }}>
                <div className={`gp${open ? '' : ' cl'}`}>
                  <span
                    className="ar"
                    role="button"
                    tabIndex={0}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setClosed((c) => ({ ...c, [g.departmentId]: open }))}
                  >
                    {open ? '▾' : '▸'}
                  </span>
                  <span
                    className={`cb${n === ids.length ? ' on' : n ? ' part' : ''}`}
                    role="checkbox"
                    aria-checked={n === ids.length}
                    tabIndex={0}
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleGroup(g)}
                  >
                    {n === ids.length ? '✓' : ''}
                  </span>
                  {g.department}
                  <small>{g.count}</small>
                </div>
                {open &&
                  g.people.map((p) => {
                    const on = picked.includes(p.id);
                    return (
                      <div className={`pr${on ? ' on' : ''}`} key={p.id} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => toggle(p.id)}>
                        <span className={`cb${on ? ' on' : ''}`}>{on ? '✓' : ''}</span>
                        <span className="mi">{p.name.slice(0, 1)}</span>
                        {p.name}
                        <small>{p.contract ? `${p.position} · 계약직` : p.position}</small>
                        <span className={`st${p.present ? '' : ' off'}`}>
                          <i className="dt"></i>
                          {p.present ? '근무 중' : '출근 전'}
                        </span>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
        <div className="mf">
          <div className="rn">
            <span>방 이름</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={picked.length < 2}
              placeholder={picked.length < 2 ? '' : '방 이름 (비우면 이름으로 만들어요)'}
              aria-label="방 이름"
              style={{ height: 38, borderRadius: 6, border: 0, outline: 0, boxShadow: picked.length >= 2 ? 'inset 0 0 0 1.5px #2456a0' : 'inset 0 0 0 1px #d1d6db', padding: '0 12px', font: 'inherit', fontSize: 14, background: '#fff' }}
            />
          </div>
          <p className="hint">한 명만 고르면 1:1 대화가 열려요</p>
          <div className="bt2">
            <a
              className="o"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onClose();
              }}
            >
              취소
            </a>
            <a
              className="p"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                create();
              }}
              style={picked.length && !busy ? undefined : { opacity: 0.45, pointerEvents: 'none' }}
            >
              {picked.length >= 2 ? `${picked.length}명과 단체 방 만들기` : picked.length === 1 ? '1:1 대화 열기' : '사람을 골라 주세요'}
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
