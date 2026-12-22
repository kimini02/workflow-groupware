import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { approvalFormApi } from '@/api/approval';
import { roleApi } from '@/api/roles';
import { userLookupApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { MENU } from '@/lib/permissions';
import { APPROVER_TYPE_OPTIONS } from '@/lib/approval';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '../design/ToneAdminForms.css';

const TYPES = [
  { type: 'text', name: '글 한 줄', tag: '글 한 줄', option: '글 한 줄' },
  { type: 'longtext', name: '긴 글', tag: '긴 글', option: '긴 글' },
  { type: 'period', name: '날짜·기간', tag: '기간', option: '날짜·기간' },
  { type: 'amount', name: '금액', tag: '금액', option: '금액 (원)' },
  { type: 'select', name: '목록에서 고르기', tag: '목록', option: '목록에서 고르기' },
  { type: 'person', name: '사람 고르기', tag: '사람 고르기', option: '사람 고르기' },
  { type: 'file', name: '파일 첨부', tag: '파일 첨부', option: '파일 첨부' },
];
const TYPE_BY = Object.fromEntries(TYPES.map((t) => [t.type, t]));

const USING_LABEL = { LEAVE: '연차', ATTENDANCE_FIX: '정정', OVERTIME: '연장', GENERAL: '품의' };

const DEFAULT_PLACEHOLDER = { amount: '0 원', person: '사람 고르기', file: '파일 올리기', select: '고르기' };

const OPTION_ROWS = [
  { key: 'skipSelf', label: '기안자가 결재선에 있으면 그 단계를 건너뜁니다' },
  { key: 'dedupeApprover', label: '같은 사람이 두 번 나오면 한 번만 결재합니다' },
  { key: 'fallbackToUpper', label: '부서장이 없으면 상위 부서장에게 갑니다' },
  { key: 'allowLineEdit', label: '기안자가 결재선을 고칠 수 있습니다' },
];

const newStep = (lineKind = 'APPROVER', approverType = 'DEPT_HEAD') => ({
  lineKind,
  approverType,
  roleCode: '',
  userId: '',
});

const toEditable = (detail) => ({
  steps: detail.steps.map(({ lineKind, approverType, roleCode, userId }) => ({
    lineKind,
    approverType,
    roleCode: roleCode || '',
    userId: userId ? String(userId) : '',
  })),
  options: { ...detail.options },
});

const stepsPayload = (steps) =>
  steps.map((s) => ({
    lineKind: s.lineKind,
    approverType: s.approverType,
    roleCode: s.approverType === 'ROLE' ? s.roleCode : null,
    userId: s.approverType === 'USER' ? Number(s.userId) : null,
  }));

let seq = 0;
const nextId = () => `n${Date.now().toString(36)}${seq++}`;

const isMissing = (err) => err?.response?.status === 404 && !err.response?.data?.code;

export default function ApprovalFormBuilderPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const can = useAuthStore((s) => s.can);
  const canUpdate = can(MENU.APPROVAL_FORM, 'U');
  const isNew = !code;

  const [ready, setReady] = useState(isNew);
  const [loadError, setLoadError] = useState('');
  const [existing, setExisting] = useState([]);
  const [roles, setRoles] = useState([]);
  const [people, setPeople] = useState([]);

  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [fields, setFields] = useState([]);
  const [fieldsMissing, setFieldsMissing] = useState(false);
  const [steps, setSteps] = useState([newStep()]);
  const [options, setOptions] = useState({
    skipSelf: true,
    dedupeApprover: true,
    fallbackToUpper: true,
    allowLineEdit: false,
  });
  const [selectedId, setSelectedId] = useState(null);
  const [editStep, setEditStep] = useState(-1);
  const [dragFrom, setDragFrom] = useState(-1);
  const [previewMode, setPreviewMode] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    approvalFormApi
      .list()
      .then((list) => {
        const order = ['LEAVE', 'ATTENDANCE_FIX', 'OVERTIME', 'GENERAL'];
        const rank = (f) => (order.includes(f.code) ? order.indexOf(f.code) : order.length);
        setExisting(
          list
            .filter((f) => !f.custom)
            .sort((a, b) => rank(a) - rank(b))
            .map((f) => USING_LABEL[f.code] || f.shortName || f.name),
        );
      })
      .catch(() => {});
    if (can(MENU.ROLE, 'V'))
      roleApi
        .list()
        .then(setRoles)
        .catch(() => {});
    userLookupApi
      .search({ size: 100 })
      .then(setPeople)
      .catch(() => {});
  }, [can]);

  useEffect(() => {
    if (isNew) return undefined;
    let alive = true;
    setReady(false);
    Promise.all([
      approvalFormApi.get(code),
      approvalFormApi.fields(code).catch((err) => (isMissing(err) ? null : Promise.reject(err))),
    ])
      .then(([detail, f]) => {
        if (!alive) return;
        const e = toEditable(detail);
        setName(detail.name);
        setPrefix(detail.prefix || '');
        setSteps(e.steps);
        setOptions((o) => ({ ...o, ...e.options }));
        setFieldsMissing(f === null);
        setFields(f?.fields || []);
        setSelectedId(f?.fields?.[0]?.id ?? null);
        setReady(true);
      })
      .catch((err) => alive && setLoadError(isMissing(err) ? 'missing' : getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [code, isNew]);

  const selected = fields.find((f) => f.id === selectedId) || null;
  const patchField = (id, patch) => setFields((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const addField = (type) => {
    const t = TYPE_BY[type];
    const f = { id: nextId(), type, label: t.name, required: false, hint: '', placeholder: '' };
    setFields((list) => [...list, f]);
    setSelectedId(f.id);
  };
  const removeField = (id) => {
    setFields((list) => {
      const i = list.findIndex((f) => f.id === id);
      const next = list.filter((f) => f.id !== id);
      setSelectedId(next[Math.min(i, next.length - 1)]?.id ?? null);
      return next;
    });
  };
  const drop = (to) => {
    if (dragFrom < 0 || dragFrom === to) return;
    setFields((list) => {
      const next = [...list];
      const [item] = next.splice(dragFrom, 1);
      next.splice(to, 0, item);
      return next;
    });
    setDragFrom(-1);
  };

  const aiDraft = async () => {
    const prompt = window.prompt('어떤 양식을 만들까요? 예: 출장 신청서 만들어 줘');
    if (!prompt?.trim()) return;
    try {
      const d = await approvalFormApi.aiDraft(prompt.trim());
      if (isNew) {
        setName(d.name);
        setPrefix((p) => p || d.prefix || '');
      }
      if (d.steps?.length && !steps.some((x) => x.approverType !== 'DEPT_HEAD' || x.lineKind !== 'APPROVER'))
        setSteps(d.steps.map((x) => ({ ...newStep(x.lineKind, x.approverType), roleCode: x.roleCode || '', userId: x.userId || '' })));
      setFields(d.fields);
      setSelectedId(d.fields.find((f) => f.type === 'amount')?.id ?? d.fields[0]?.id ?? null);
      setFieldsMissing(false);
      toast.success('초안을 만들었어요. 칸을 눌러 고쳐 보세요.');
    } catch (err) {
      if (isMissing(err)) toast.info('준비 중인 기능이에요');
      else toast.error(getErrorMessage(err));
    }
  };

  const stepName = (s) => {
    if (s.approverType === 'DEPT_HEAD') return '기안자의 부서장';
    if (s.approverType === 'UPPER_DEPT_HEAD') return '기안자의 상위 부서장';
    if (s.approverType === 'ROLE') return roles.find((r) => r.code === s.roleCode)?.name || '역할 고르기';
    const p = people.find((x) => String(x.id) === String(s.userId));
    return p ? `${p.department} ${p.name}` : '사원 고르기';
  };
  const stepKind = (s) =>
    `${s.lineKind === 'REFERENCE' ? '참조' : '결재'}${s.approverType === 'ROLE' ? ' · 역할' : s.approverType === 'USER' ? ' · 사람 지정' : ''}`;
  const setStep = (i, patch) => setSteps((list) => list.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const removeStep = (i) => {
    setSteps((list) => list.filter((_, k) => k !== i));
    setEditStep(-1);
  };
  const addStep = (lineKind) => {
    setSteps((list) => [...list, newStep(lineKind)]);
    setEditStep(steps.length);
  };

  const approverCount = steps.filter((s) => s.lineKind === 'APPROVER').length;
  const incomplete = steps.some(
    (s) => (s.approverType === 'ROLE' && !s.roleCode) || (s.approverType === 'USER' && !s.userId),
  );

  const publish = async () => {
    if (busy) return;
    if (isNew && !name.trim()) return toast.error('양식 이름을 적어 주세요.');
    if (isNew && !/^[A-Z]{2}$/.test(prefix)) return toast.error('문서 번호 앞글자는 영문 대문자 두 글자예요.');
    if (approverCount === 0) return toast.error('결재자 단계가 하나 이상 있어야 합니다.');
    if (incomplete) return toast.error('결재자를 모두 정해 주세요.');
    setBusy(true);
    try {
      if (isNew) {
        const made = await approvalFormApi.create({
          name: name.trim(),
          prefix,
          fields,
          steps: stepsPayload(steps),
          options,
        });
        toast.success(`'${made.name}' 양식을 게시했어요.`);
        navigate(`/approval-forms/${made.code}`, { replace: true });
      } else {
        await approvalFormApi.saveSteps(code, stepsPayload(steps));
        await approvalFormApi.updateOptions(code, options);
        if (!fieldsMissing) await approvalFormApi.saveFields(code, fields);
        toast.success('저장했어요. 지금부터 기안하는 문서에 적용됩니다.');
      }
    } catch (err) {
      if (isMissing(err)) toast.info('준비 중인 기능이에요');
      else toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const meta = useMemo(() => existing.join('·'), [existing]);

  if (loadError === 'missing') return <ComingSoon />;
  if (loadError) return <EmptyState title="결재 양식을 불러오지 못했습니다" description={loadError} />;
  if (!ready) return <PageLoader />;

  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };
  let approverNo = 0;

  return (
    <div className="pg-ToneAdminForms pg-root">
      <main className="main">
        <div className="bc">
          <Link to="/approval-forms">결재 양식</Link> ›
        </div>
        <div className="hh">
          {isNew ? (
            <input
              className="nm"
              aria-label="양식 이름"
              value={name}
              placeholder="양식 이름"
              style={{ width: `${Math.max(name.length, 5) * 1.05 + 0.5}em` }}
              onChange={(e) => setName(e.target.value)}
            />
          ) : (
            <h1>{name}</h1>
          )}
          <span className="tg">{isNew ? '작성 중' : '게시됨'}</span>
          <div className="sp">
            <a className="o" href="#preview" onClick={stop(() => setPreviewMode((v) => !v))}>
              {previewMode ? '편집 화면으로 돌아가기' : '직원 화면으로 미리보기'}
            </a>
            {canUpdate && (
              <a className={`p${busy ? ' off' : ''}`} href="#publish" onClick={stop(publish)}>
                {isNew ? '양식 게시' : '저장'}
              </a>
            )}
          </div>
        </div>
        <div className="meta">
          <span>
            문서 번호 앞글자{' '}
            {isNew ? (
              <input
                className="pf"
                aria-label="문서 번호 앞글자"
                value={prefix}
                maxLength={2}
                placeholder="BT"
                onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              />
            ) : (
              <b>{prefix}</b>
            )}
          </span>
          <span>
            쓸 수 있는 사람 <b>전 직원</b>
          </span>
          <span>
            지금 쓰는 양식 <b>{meta}</b>
          </span>
        </div>

        <div className="cols">
          <div className="pl">
            <a className="ai" href="#ai" onClick={stop(aiDraft)}>
              <b>AI로 초안 만들기</b>"출장 신청서 만들어 줘"처럼 쓰면 칸을 제안합니다
            </a>
            <h4>칸 추가</h4>
            {TYPES.map((t) => (
              <div
                key={t.type}
                className="pi"
                role="button"
                tabIndex={0}
                onClick={() => canUpdate && !fieldsMissing && addField(t.type)}
                onKeyDown={(e) => e.key === 'Enter' && canUpdate && !fieldsMissing && addField(t.type)}
              >
                {t.name}
                <span>+</span>
              </div>
            ))}
          </div>

          <div className="pv">
            <div className="cap">직원이 보게 될 모습 · 칸을 끌어서 순서를 바꿉니다</div>
            {fieldsMissing ? (
              <ComingSoon />
            ) : (
              <div className="doc">
                <h3>{name || '새 양식'}</h3>
                {fields.length === 0 && <p className="emp">왼쪽에서 칸을 더하거나 AI로 초안을 만들어 보세요.</p>}
                {fields.map((f, i) => {
                  const t = TYPE_BY[f.type] || TYPE_BY.text;
                  const ph = f.placeholder || DEFAULT_PLACEHOLDER[f.type] || '';
                  return (
                    <div
                      key={f.id}
                      className={`f${!previewMode && f.id === selectedId ? ' on' : ''}`}
                      draggable={canUpdate && !previewMode}
                      onDragStart={() => setDragFrom(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => drop(i)}
                      onClick={() => setSelectedId(f.id)}
                    >
                      {!previewMode && <span className="gr">⋮⋮</span>}
                      {!previewMode && <span className="ty">{t.tag}</span>}
                      <label>
                        {f.label}
                        {f.required && <em>*</em>}
                      </label>
                      {f.type === 'period' ? (
                        <div className="two">
                          <div className="in">시작일</div>
                          <div className="in">끝나는 날</div>
                        </div>
                      ) : (
                        <div className={`in${f.type === 'longtext' ? ' tall' : ''}`}>{ph}</div>
                      )}
                      {f.hint && <div className="hint">{f.hint}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="rp">
            {!fieldsMissing && (
              <section>
                <h4>선택한 칸{selected ? ` · ${selected.label}` : ''}</h4>
                {selected ? (
                  <div className="kv">
                    <span className="k">칸 이름</span>
                    <input
                      className="ip"
                      value={selected.label}
                      disabled={!canUpdate}
                      onChange={(e) => patchField(selected.id, { label: e.target.value })}
                    />
                    <span className="k">종류</span>
                    <select
                      className="ip sel"
                      value={selected.type}
                      disabled={!canUpdate}
                      onChange={(e) => patchField(selected.id, { type: e.target.value })}
                    >
                      {TYPES.map((t) => (
                        <option key={t.type} value={t.type}>
                          {t.option}
                        </option>
                      ))}
                    </select>
                    <span className="k">필수</span>
                    <span
                      className={`tgl${selected.required ? '' : ' off'}`}
                      role="switch"
                      aria-checked={selected.required}
                      tabIndex={0}
                      onClick={() => canUpdate && patchField(selected.id, { required: !selected.required })}
                      onKeyDown={(e) => e.key === 'Enter' && canUpdate && patchField(selected.id, { required: !selected.required })}
                    >
                      <i />
                      {selected.required ? '꼭 적어야 합니다' : '비워 둘 수 있습니다'}
                    </span>
                    <span className="k">안내 글</span>
                    <input
                      className="ip"
                      value={selected.hint}
                      disabled={!canUpdate}
                      onChange={(e) => patchField(selected.id, { hint: e.target.value })}
                    />
                  </div>
                ) : (
                  <p className="hintp">가운데에서 칸을 누르면 여기서 고칠 수 있어요.</p>
                )}
                {selected && canUpdate && (
                  <a className="del" href="#del" onClick={stop(() => removeField(selected.id))}>
                    이 칸 지우기
                  </a>
                )}
              </section>
            )}
            <section>
              <h4>결재선</h4>
              {steps.map((s, i) => {
                const isApprover = s.lineKind === 'APPROVER';
                if (isApprover) approverNo += 1;
                return (
                  <div key={i}>
                    <div
                      className="st"
                      role="button"
                      tabIndex={0}
                      onClick={() => setEditStep(editStep === i ? -1 : i)}
                      onKeyDown={(e) => e.key === 'Enter' && setEditStep(editStep === i ? -1 : i)}
                    >
                      <span className={`n${isApprover ? '' : ' rf'}`}>{isApprover ? approverNo : '참'}</span>
                      <div>
                        <b>{stepName(s)}</b>
                        <small>{stepKind(s)}</small>
                      </div>
                      {canUpdate && (
                        <span
                          className="x"
                          role="button"
                          aria-label={`${i + 1}번째 단계 지우기`}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeStep(i);
                          }}
                        >
                          ✕
                        </span>
                      )}
                    </div>
                    {editStep === i && canUpdate && (
                      <div className="se">
                        <select value={s.lineKind} onChange={(e) => setStep(i, { lineKind: e.target.value })}>
                          <option value="APPROVER">결재</option>
                          <option value="REFERENCE">참조</option>
                        </select>
                        <select value={s.approverType} onChange={(e) => setStep(i, { approverType: e.target.value })}>
                          {APPROVER_TYPE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        {s.approverType === 'ROLE' && (
                          <select value={s.roleCode} onChange={(e) => setStep(i, { roleCode: e.target.value })}>
                            <option value="">역할 고르기</option>
                            {roles.map((r) => (
                              <option key={r.code} value={r.code}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        )}
                        {s.approverType === 'USER' && (
                          <select value={s.userId} onChange={(e) => setStep(i, { userId: e.target.value })}>
                            <option value="">사원 고르기</option>
                            {people.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} {p.title} · {p.department}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {canUpdate && (
                <div className="add">
                  <a href="#step" onClick={stop(() => addStep('APPROVER'))}>
                    + 결재 단계
                  </a>
                  <a href="#ref" onClick={stop(() => addStep('REFERENCE'))}>
                    + 참조
                  </a>
                </div>
              )}
              <div
                className="cd"
                role="button"
                tabIndex={0}
                onClick={() => toast.info('조건별 결재선은 앞으로 만들 기능이에요.')}
                onKeyDown={(e) => e.key === 'Enter' && toast.info('조건별 결재선은 앞으로 만들 기능이에요.')}
              >
                <b>+ 조건 추가</b> 예: 예상 경비가 100만 원을 넘으면 본부장을 더합니다
                <small>조건별 결재선은 앞으로 만들 기능입니다</small>
              </div>
            </section>
            <div className="op">
              {OPTION_ROWS.map((o) => (
                <label
                  key={o.key}
                  onClick={(e) => {
                    e.preventDefault();
                    if (canUpdate) setOptions((v) => ({ ...v, [o.key]: !v[o.key] }));
                  }}
                >
                  <span className={`bx${options[o.key] ? '' : ' off'}`}>{options[o.key] ? '✓' : ''}</span>
                  {o.label}
                </label>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
