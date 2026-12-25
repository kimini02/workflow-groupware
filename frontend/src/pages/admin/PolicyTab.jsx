import { useEffect, useMemo, useState } from 'react';
import { companySettingsApi } from '@/api/adminRules';
import { getErrorMessage } from '@/lib/errors';
import { isMissing } from '@/lib/missing';
import { toast } from '@/lib/toast';
import { DtError, DtSkeleton, DtSoon } from '@/components/detail/Dt';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const koDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};
const longDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')} (${WD[d.getDay()]})`;
};

const LockIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

const labelOf = (field, value) => field.options.find(([v]) => String(v) === String(value))?.[1] ?? String(value);

/** 회사 설정 한 탭 (⑦-14e 초과근무 탭과 같은 모양): 왼쪽 칸, 오른쪽 적용 미리보기 */
export default function PolicyTab({ spec }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setState('loading');
    try {
      const r = await companySettingsApi.tab(spec.slug);
      setData(r);
      setForm({ ...r.settings, effectiveFrom: r.nextEffectiveFrom });
      setState('ok');
    } catch (err) {
      setState(isMissing(err) ? 'missing' : 'error');
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.slug]);

  const inputs = spec.fields.filter((f) => f.key);
  const changes = useMemo(() => {
    if (!data || !form) return [];
    return inputs
      .filter((f) => String(data.settings[f.key]) !== String(form[f.key]))
      .map((f) => `${f.label} ${labelOf(f, data.settings[f.key])} → ${labelOf(f, form[f.key])}`);
  }, [data, form, inputs]);

  if (state === 'missing') return <DtSoon />;
  if (state === 'error') return <DtError onRetry={load} />;
  if (state === 'loading' || !data || !form) return <DtSkeleton rows={5} />;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };
  const apply = async () => {
    if (busy) return;
    if (!changes.length) return toast('바뀐 내용이 없어요');
    setBusy(true);
    try {
      await companySettingsApi.saveTab(spec.slug, form);
      toast(`${koDate(form.effectiveFrom)}부터 적용돼요`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cols">
      <div className="fm">
        {spec.fields.map((f) =>
          f.type === 'lock' ? (
            <div className="it" key={f.label}>
              <span className="k">{f.label}</span>
              <div>
                <div className="lock" style={{ marginTop: 10 }}>
                  <LockIcon />
                  <span>{f.text}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="it" key={f.key}>
              <span className="k">{f.label}</span>
              <div>
                {f.type === 'seg' ? (
                  <div className="seg">
                    {f.options.map(([value, label]) => (
                      <span
                        key={value}
                        className={String(form[f.key]) === String(value) ? 'on' : ''}
                        role="button"
                        tabIndex={0}
                        onClick={() => set(f.key, value)}
                        onKeyDown={(e) => e.key === 'Enter' && set(f.key, value)}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="num">
                    <select
                      className="in sel"
                      style={{ width: 150 }}
                      aria-label={f.label}
                      value={form[f.key]}
                      onChange={(e) => set(f.key, Number(e.target.value))}
                    >
                      {f.options.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {f.suffix}
                  </div>
                )}
                {f.hint && <p className="qh">{f.hint}</p>}
              </div>
            </div>
          ),
        )}
        <div className="it">
          <span className="k">적용 시작일</span>
          <div>
            <span className="in sel dt" style={{ width: 190 }}>
              {longDate(form.effectiveFrom)}
              <input
                type="date"
                aria-label="적용 시작일"
                value={form.effectiveFrom}
                onChange={(e) => set('effectiveFrom', e.target.value)}
              />
            </span>
          </div>
        </div>
      </div>
      <aside className="eff">
        <h4>적용 미리보기</h4>
        <div className="eb">
          <b>
            {koDate(form.effectiveFrom)}부터 전 직원 {data.headcount}명
          </b>
          <br />
          {changes.length ? (
            changes.map((c) => (
              <span key={c} className="ch" style={{ display: 'block' }}>
                {c}
              </span>
            ))
          ) : (
            <span style={{ color: '#6b7684' }}>바뀐 내용이 없어요</span>
          )}
        </div>
        <ul className="el">
          {data.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <div className="btn">
          <a
            className="o"
            href="#cancel"
            onClick={stop(() => setForm({ ...data.settings, effectiveFrom: data.nextEffectiveFrom }))}
          >
            취소
          </a>
          <a className={`p${busy || !changes.length ? ' off' : ''}`} href="#apply" onClick={stop(apply)}>
            {koDate(form.effectiveFrom)}부터 적용
          </a>
        </div>
      </aside>
    </div>
  );
}
