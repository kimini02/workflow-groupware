import { useEffect, useMemo, useState } from 'react';
import { companySettingsApi } from '@/api/adminRules';
import { getErrorMessage } from '@/lib/errors';
import { isMissing } from '@/lib/missing';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import PolicyTab from './PolicyTab';
import { TAB_SPECS } from './policySpecs';
import '../design/ToneAdminSettings.css';

const TABS = ['초과근무', '수당', '외근·출장·재택', '휴가', '근태 마감'];
const TAB_SLUG = { 수당: 'pay', '외근·출장·재택': 'field', 휴가: 'leave', '근태 마감': 'close' };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const HOURS = [40, 44, 46, 48, 50, 52];
const OT_LABEL = { BEFORE: '근무 전', NEXT_DAY: '다음 근무일' };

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

export default function CompanySettingsPage() {
  const [tab, setTab] = useState('초과근무');
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = await companySettingsApi.overtime();
      setData(r);
      setForm({ ...r.settings, effectiveFrom: r.nextEffectiveFrom });
    } catch (err) {
      if (isMissing(err)) setMissing(true);
      else setError(getErrorMessage(err));
    }
  };
  useEffect(() => {
    load();
  }, []);

  const changes = useMemo(() => {
    if (!data || !form) return [];
    const s = data.settings;
    const out = [];
    if (s.deadline !== form.deadline)
      out.push(`연장근무 신청 기한 ${OT_LABEL[s.deadline]} → ${OT_LABEL[form.deadline]}`);
    if (s.saturday !== form.saturday)
      out.push(`토요일 근무 ${form.saturday === 'OVERTIME' ? '연장근무로 계산' : '휴일근무로 계산'}`);
    if (s.weeklyAlertHours !== form.weeklyAlertHours)
      out.push(`주간 알림 ${s.weeklyAlertHours}시간 → ${form.weeklyAlertHours}시간`);
    return out;
  }, [data, form]);

  const apply = async () => {
    if (busy) return;
    if (!changes.length) return toast.info('바뀐 내용이 없어요.');
    setBusy(true);
    try {
      await companySettingsApi.saveOvertime(form);
      toast.success(`${koDate(form.effectiveFrom)}부터 적용돼요.`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (missing) return <ComingSoon />;
  if (error) return <EmptyState title="회사 설정을 불러오지 못했습니다" description={error} />;
  if (!data || !form) return <PageLoader />;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };
  const first = changes[0];

  return (
    <div className="pg-ToneAdminSettings pg-root">
      <main className="main">
        <div className="hh">
          <h1>회사 설정</h1>
          <span>주식회사 플로우랩</span>
        </div>
        <div className="tb" role="tablist">
          {TABS.map((t) => (
            <a
              key={t}
              className={t === tab ? 'on' : ''}
              role="tab"
              aria-selected={t === tab}
              href={`#${t}`}
              onClick={stop(() => setTab(t))}
            >
              {t}
            </a>
          ))}
        </div>

        {tab !== '초과근무' ? (
          <PolicyTab key={tab} spec={TAB_SPECS[TAB_SLUG[tab]]} />
        ) : (
          <div className="cols">
            <div className="fm">
              <div className="it">
                <span className="k">신청 기한</span>
                <div>
                  <div className="seg">
                    {Object.entries(OT_LABEL).map(([value]) => (
                      <span
                        key={value}
                        className={form.deadline === value ? 'on' : ''}
                        role="button"
                        tabIndex={0}
                        onClick={() => set('deadline', value)}
                      >
                        {value === 'BEFORE' ? '근무 전까지' : '다음 근무일까지 허용'}
                      </span>
                    ))}
                  </div>
                  <p className="qh">승인자는 부서장입니다. 부서장 본인 신청은 상위 부서장이 승인합니다.</p>
                </div>
              </div>
              <div className="it">
                <span className="k">토요일 근무</span>
                <div>
                  <div className="seg">
                    <span
                      className={form.saturday === 'OVERTIME' ? 'on' : ''}
                      role="button"
                      tabIndex={0}
                      onClick={() => set('saturday', 'OVERTIME')}
                    >
                      연장근무로 계산
                    </span>
                    <span
                      className={form.saturday === 'HOLIDAY' ? 'on' : ''}
                      role="button"
                      tabIndex={0}
                      onClick={() => set('saturday', 'HOLIDAY')}
                    >
                      휴일근무로 계산
                    </span>
                  </div>
                  <p className="qh">토요일을 휴무일로 봅니다. 일요일·공휴일 근무는 항상 휴일근무입니다.</p>
                </div>
              </div>
              <div className="it">
                <span className="k">주간 근무시간 알림</span>
                <div>
                  <div className="num">
                    <select
                      className="in sel"
                      style={{ width: 110 }}
                      aria-label="주간 근무시간 알림 기준"
                      value={form.weeklyAlertHours}
                      onChange={(e) => set('weeklyAlertHours', Number(e.target.value))}
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>
                          {h}시간
                        </option>
                      ))}
                    </select>
                    이상이면 본인과 부서장에게 알림
                  </div>
                  <div className="lock">
                    <LockIcon />
                    <span>주 52시간을 넘는 신청은 받지 않습니다. 법정 한도라 변경할 수 없습니다.</span>
                  </div>
                </div>
              </div>
              <div className="it">
                <span className="k">미승인 초과근무</span>
                <div>
                  <div className="lock" style={{ marginTop: 10 }}>
                    <LockIcon />
                    <span>부서장이 건별로 인정 여부를 정해야 월 마감할 수 있습니다. 자동으로 제외하지 않습니다.</span>
                  </div>
                </div>
              </div>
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
                {form.deadline !== data.settings.deadline ? (
                  <>
                    연장근무 신청 기한{' '}
                    <span className="ch">
                      {OT_LABEL[data.settings.deadline]} → {OT_LABEL[form.deadline]}
                    </span>
                  </>
                ) : first ? (
                  <span className="ch">{first}</span>
                ) : (
                  <>
                    연장근무 신청 기한 <span className="ch">{OT_LABEL[form.deadline]}</span>
                  </>
                )}
              </div>
              <ul className="el">
                {data.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
              <a className="lnk" href="#history" onClick={stop(() => toast.info('변경 이력은 준비 중이에요.'))}>
                변경 이력 ›
              </a>
              <div className="btn">
                <a
                  className="o"
                  href="#cancel"
                  onClick={stop(() => setForm({ ...data.settings, effectiveFrom: data.nextEffectiveFrom }))}
                >
                  취소
                </a>
                <a className={`p${busy ? ' off' : ''}`} href="#apply" onClick={stop(apply)}>
                  {koDate(form.effectiveFrom)}부터 적용
                </a>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
