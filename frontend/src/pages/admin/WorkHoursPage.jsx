import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { workHoursApi } from '@/api/adminRules';
import { departmentApi } from '@/api/org';
import { userLookupApi } from '@/api/users';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { confirm } from '@/lib/confirm';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { flattenTree } from '@/lib/orgTree';
import '../design/ToneAdminWorkHours.css';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 7];
const GRACES = [0, 5, 10, 15, 20, 30];
const HALF_TIMES = ['12:00', '13:00', '14:00', '15:00', '16:00'];

const dateParts = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: WD[d.getDay()] };
};
const longDate = (iso) => {
  if (!iso) return '';
  const { y, m, d, w } = dateParts(iso);
  return `${y}. ${String(m).padStart(2, '0')}. ${String(d).padStart(2, '0')} (${w})`;
};
const koDate = (iso) => {
  if (!iso) return '';
  const { m, d } = dateParts(iso);
  return `${m}월 ${d}일`;
};

/** 24시간 'HH:MM' 입력 (브라우저 지역에 따라 오전/오후로 보이는 time 입력 대신) */
function TimeInput({ value, onChange, className = '', style, label }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commit = () => {
    const digits = text.replace(/[^\d]/g, '');
    const padded = digits.length <= 2 ? `${digits.padStart(2, '0')}00` : digits.padStart(4, '0');
    const next = `${padded.slice(0, 2)}:${padded.slice(2, 4)}`;
    if (digits && /^([01]\d|2[0-3]):[0-5]\d$/.test(next)) onChange(next);
    else setText(value);
  };
  return (
    <input
      className={className}
      style={style}
      aria-label={label}
      inputMode="numeric"
      maxLength={5}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  );
}

const isMissing = (err) => err?.response?.status === 404 && !err.response?.data?.code;

const emptyDraft = (defaults, effectiveFrom) => ({
  id: null,
  name: '',
  isDefault: false,
  kind: 'FIXED',
  start: defaults?.start || '09:00',
  end: defaults?.end || '18:00',
  flexFrom: '08:00',
  flexTo: '10:00',
  hours: 8,
  graceMin: defaults?.graceMin ?? 10,
  breakStart: defaults?.breakStart || '12:00',
  breakEnd: defaults?.breakEnd || '13:00',
  days: [1, 2, 3, 4, 5],
  halfCutoff: defaults?.halfCutoff || '14:00',
  targets: [],
  effectiveFrom,
  reason: '',
});

const sig = (p) => JSON.stringify({ ...p, days: [...p.days].sort(), targets: p.targets.map((t) => `${t.type}${t.id}`) });

export default function WorkHoursPage() {
  const [policies, setPolicies] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null); // number | 'new'
  const [form, setForm] = useState(null);
  const [nextFrom, setNextFrom] = useState('');
  const [depts, setDepts] = useState([]);
  const [people, setPeople] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const load = async (keep) => {
    try {
      const r = await workHoursApi.list();
      setPolicies(r.policies);
      setNextFrom(r.defaultEffectiveFrom);
      setSelectedId((cur) => keep ?? cur ?? r.policies.find((p) => !p.isDefault)?.id ?? r.policies[0]?.id);
    } catch (err) {
      if (isMissing(err)) setMissing(true);
      else setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
    departmentApi
      .tree()
      .then((t) => setDepts(flattenTree(t).slice(1)))
      .catch(() => {});
    userLookupApi
      .search({ size: 100 })
      .then(setPeople)
      .catch(() => {});
  }, []);

  const saved = useMemo(
    () => (selectedId === 'new' ? null : policies?.find((p) => p.id === selectedId) || null),
    [policies, selectedId],
  );
  const defaults = policies?.find((p) => p.isDefault);

  useEffect(() => {
    if (!policies) return;
    if (selectedId === 'new') setForm(emptyDraft(defaults, nextFrom));
    else if (saved) setForm({ ...saved });
  }, [saved, selectedId, policies, defaults, nextFrom]);

  // 미리보기: 편집 내용이 바뀌면 잠깐 뒤에 다시 계산
  useEffect(() => {
    if (!form) return undefined;
    const my = ++seq.current;
    const t = setTimeout(() => {
      workHoursApi
        .preview({ ...form, name: form.name || '새 근무 시간' })
        .then((r) => my === seq.current && setPreview(r))
        .catch(() => my === seq.current && setPreview(null));
    }, 250);
    return () => clearTimeout(t);
  }, [form]);

  const dirty = Boolean(form && (selectedId === 'new' || (saved && sig(form) !== sig(saved))));
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const onInput = (key) => (e) => set(key, e.target.value);
  const toggleDay = (d) =>
    setForm((f) => ({ ...f, days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d] }));

  const guard = async (fn) => {
    if (dirty && !(await confirm({ title: '저장하지 않은 변경이 있어요', description: '옮기면 바꾼 내용이 사라져요.', confirmText: '버리고 이동', tone: 'danger' })))
      return;
    fn();
  };

  const apply = async () => {
    if (busy || !form) return;
    setBusy(true);
    try {
      if (selectedId === 'new') {
        const made = await workHoursApi.create(form);
        toast.success(`'${made.name}' 근무 시간을 만들었어요.`);
        await load(made.id);
      } else {
        await workHoursApi.update(selectedId, form);
        toast.success(`${koDate(form.effectiveFrom)}부터 적용돼요.`);
        await load(selectedId);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!saved || saved.isDefault) return;
    const ok = await confirm({
      title: `'${saved.name}' 근무 시간을 지울까요?`,
      description: '대상이던 사원은 회사 기본을 따릅니다.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await workHoursApi.remove(saved.id);
      toast.success('근무 시간을 지웠어요.');
      setSelectedId(null);
      await load(defaults?.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addTarget = (value) => {
    if (!value) return;
    const [type, id] = value.split(':');
    setForm((f) =>
      f.targets.some((t) => t.type === type && t.id === Number(id))
        ? f
        : {
            ...f,
            targets: [
              ...f.targets,
              {
                type,
                id: Number(id),
                name:
                  type === 'DEPT'
                    ? depts.find((d) => d.id === Number(id))?.name
                    : people.find((p) => p.id === Number(id))?.name,
              },
            ],
          },
    );
  };
  const removeTarget = (t) =>
    setForm((f) => ({ ...f, targets: f.targets.filter((x) => !(x.type === t.type && x.id === t.id)) }));

  if (missing) return <ComingSoon />;
  if (error) return <EmptyState title="근무 시간을 불러오지 못했습니다" description={error} />;
  if (!policies || !form) return <PageLoader />;

  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };
  const isNew = selectedId === 'new';
  const flex = form.kind === 'FLEX';

  return (
    <div className="pg-ToneAdminWorkHours pg-root">
      <main className="main">
        <div className="hh">
          <h1>근무 시간</h1>
          <span>주식회사 플로우랩</span>
          <a className="add" href="#new" onClick={stop(() => guard(() => setSelectedId('new')))}>
            + 근무 시간 추가
          </a>
        </div>
        <div className="cols">
          <div>
            {policies.map((p) => (
              <a
                key={p.id}
                className={`pl${p.id === selectedId ? ' on' : ''}`}
                href={`#policy-${p.id}`}
                onClick={stop(() => guard(() => setSelectedId(p.id)))}
              >
                <b>
                  {p.name}
                  {p.isDefault && <span className="df">기본</span>}
                </b>
                <span>{p.timeText}</span>
                <span className="who">{p.who}</span>
              </a>
            ))}
            {isNew && (
              <a className="pl on" href="#new" onClick={stop(() => {})}>
                <b>{form.name || '새 근무 시간'}</b>
                <span>만드는 중</span>
              </a>
            )}
            <p className="ord">
              적용 순서
              <br />
              <b>직원 지정 → 팀 지정 → 회사 기본</b>
              <br />
              한 사람에게는 하나만 적용됩니다.
            </p>
          </div>

          <section className="dp">
            <div className="dh">
              <input
                className="h3"
                aria-label="근무 시간 이름"
                value={form.name}
                placeholder="근무 시간 이름"
                onChange={onInput('name')}
                disabled={form.isDefault}
              />
            </div>
            <div className="two">
              <div className="fm2" style={{ marginTop: 0 }}>
                <span className="k">근무 방식</span>
                <div className="seg">
                  <span className={flex ? '' : 'on'} role="button" tabIndex={0} onClick={() => set('kind', 'FIXED')}>
                    고정 근무
                  </span>
                  <span className={flex ? 'on' : ''} role="button" tabIndex={0} onClick={() => set('kind', 'FLEX')}>
                    시차 출퇴근
                  </span>
                </div>

                <span className="k">{flex ? '출근 시간대' : '근무 시간'}</span>
                {flex ? (
                  <div className="row">
                    <TimeInput className="in" style={{ width: 96 }} value={form.flexFrom} onChange={(v) => set('flexFrom', v)} label="출근 가능 시작" />
                    <span style={{ color: '#6b7684' }}>–</span>
                    <TimeInput className="in" style={{ width: 96 }} value={form.flexTo} onChange={(v) => set('flexTo', v)} label="출근 가능 끝" />
                    <span className="sfx">에 출근하고</span>
                    <input
                      className="in"
                      type="number"
                      min="1"
                      max="12"
                      style={{ width: 64 }}
                      value={form.hours}
                      onChange={(e) => set('hours', Number(e.target.value))}
                    />
                    <span className="sfx">시간 근무</span>
                  </div>
                ) : (
                  <div className="row">
                    <TimeInput className="in" style={{ width: 96 }} value={form.start} onChange={(v) => set('start', v)} label="출근 시각" />
                    <span style={{ color: '#6b7684' }}>–</span>
                    <TimeInput className="in" style={{ width: 96 }} value={form.end} onChange={(v) => set('end', v)} label="퇴근 시각" />
                  </div>
                )}

                <span className="k">지각 기준</span>
                <div className="row">
                  <select
                    className="in sel"
                    style={{ width: 96 }}
                    value={form.graceMin}
                    onChange={(e) => set('graceMin', Number(e.target.value))}
                  >
                    {GRACES.map((g) => (
                      <option key={g} value={g}>
                        {g}분
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: 14, color: '#4e5968' }}>출근 시각 이후 이 시간까지는 정상 출근</span>
                </div>

                <span className="k">휴게 시간</span>
                <span className="in brk" style={{ width: 206 }}>
                  <TimeInput value={form.breakStart} onChange={(v) => set('breakStart', v)} label="휴게 시작" />
                  <i>–</i>
                  <TimeInput value={form.breakEnd} onChange={(v) => set('breakEnd', v)} label="휴게 끝" />
                </span>

                <span className="k">근무일</span>
                <span className="days">
                  {DAY_ORDER.map((d) => (
                    <span
                      key={d}
                      className={form.days.includes(d) ? 'on' : ''}
                      role="checkbox"
                      aria-checked={form.days.includes(d)}
                      tabIndex={0}
                      onClick={() => toggleDay(d)}
                      onKeyDown={(e) => e.key === 'Enter' && toggleDay(d)}
                    >
                      {WD[d % 7]}
                    </span>
                  ))}
                </span>

                <span className="k">반차 기준</span>
                <div>
                  <select
                    className="in sel"
                    style={{ width: 206 }}
                    value={form.halfCutoff}
                    onChange={onInput('halfCutoff')}
                  >
                    {HALF_TIMES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <p className="qh">
                    오전 반차는 {form.halfCutoff}까지 출근, 오후 반차는 {form.halfCutoff} 이후 퇴근
                  </p>
                </div>

                <span className="k">적용 대상</span>
                {form.isDefault ? (
                  <span style={{ fontSize: 14, color: '#4e5968', paddingTop: 7 }}>다른 근무 시간이 지정되지 않은 모든 사원</span>
                ) : (
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    {form.targets.map((t) => (
                      <span
                        key={`${t.type}${t.id}`}
                        className="chip on"
                        role="button"
                        tabIndex={0}
                        title="눌러서 빼기"
                        onClick={() => removeTarget(t)}
                        onKeyDown={(e) => e.key === 'Enter' && removeTarget(t)}
                      >
                        {t.name}
                      </span>
                    ))}
                    <span className="chip add pick">
                      + 부서·사원 추가
                      <select
                        aria-label="부서·사원 추가"
                        value=""
                        onChange={(e) => {
                          addTarget(e.target.value);
                          e.target.value = '';
                        }}
                      >
                        <option value="">고르기</option>
                        <optgroup label="부서">
                          {depts.map((d) => (
                            <option key={d.id} value={`DEPT:${d.id}`}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="사원">
                          {people.map((p) => (
                            <option key={p.id} value={`USER:${p.id}`}>
                              {p.name} · {p.department}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </span>
                  </div>
                )}

                <span className="k">적용 시작일</span>
                <span className="in sel dt" style={{ width: 206 }}>
                  {longDate(form.effectiveFrom)}
                  <input type="date" value={form.effectiveFrom} onChange={onInput('effectiveFrom')} aria-label="적용 시작일" />
                </span>

                <span className="k">변경 사유</span>
                <input className="in" placeholder="선택 입력" value={form.reason} onChange={onInput('reason')} />
              </div>

              <aside className="eff">
                <h4>적용 미리보기</h4>
                {preview ? (
                  <>
                    <div className="eb">
                      <b>
                        {koDate(preview.effectiveFrom)}부터 {preview.changedCount}명
                      </b>{' '}
                      변경
                      <br />
                      {preview.before.start === preview.after.start && preview.before.end === preview.after.end ? (
                        '출퇴근 시각은 그대로예요.'
                      ) : (
                        <>
                          출근{' '}
                          <span className="ch">
                            {preview.before.start} → {preview.after.start}
                          </span>{' '}
                          · 퇴근{' '}
                          <span className="ch">
                            {preview.before.end} → {preview.after.end}
                          </span>
                        </>
                      )}
                    </div>
                    <ul className="el">
                      {preview.notes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                    <div className="jd">
                      <div className="h">09:24 출근 시 판정</div>
                      {preview.judge.map((j) => (
                        <div key={j.date} className="r">
                          <span>{j.date}</span>
                          <em>{j.rule}</em>
                          <span className={j.result === 'ok' ? 'ok' : 'late'}>{j.result === 'ok' ? '정상' : '지각'}</span>
                        </div>
                      ))}
                    </div>
                    <Link className="lnk" to="/org/employees">
                      대상 {preview.changedCount}명 보기 ›
                    </Link>
                  </>
                ) : (
                  <p className="qh">바꾸면 여기에서 누구에게 어떻게 적용되는지 미리 볼 수 있어요.</p>
                )}
              </aside>
            </div>
            <div className="bt2">
              {!isNew && !form.isDefault && (
                <a className="g" href="#delete" onClick={stop(remove)}>
                  삭제
                </a>
              )}
              <a
                className="o"
                href="#cancel"
                onClick={stop(() => (isNew ? setSelectedId(defaults?.id) : setForm({ ...saved })))}
              >
                취소
              </a>
              <a
                className={`p${busy ? ' off' : ''}`}
                href="#apply"
                onClick={stop(() => (dirty ? apply() : toast.info('바뀐 내용이 없어요.')))}
              >
                {isNew ? '만들기' : `${koDate(form.effectiveFrom)}부터 적용`}
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
