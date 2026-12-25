import { useCallback, useEffect, useState } from 'react';
import { holidayApi } from '@/api/org';
import { useAuthStore } from '@/store/authStore';
import { MENU } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { confirm } from '@/lib/confirm';
import { DtModal, DtState } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const weekdayOf = (date) => WEEKDAYS[new Date(`${date}T00:00:00`).getDay()];

/** 공휴일 등록 팝업 (P5) */
function HolidayModal({ year, onClose, onSaved }) {
  const [form, setForm] = useState({ date: `${year}-01-01`, name: '', substitute: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const ok = form.date && form.name.trim();

  const submit = async (e) => {
    e.preventDefault();
    if (!ok || saving) return;
    setSaving(true);
    setError('');
    try {
      await holidayApi.create({ ...form, name: form.name.trim() });
      toast('공휴일을 등록했어요');
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DtModal
      title="공휴일 등록"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose}>
            취소
          </button>
          <button type="submit" form="holiday-form" className="p" disabled={!ok || saving}>
            등록
          </button>
        </>
      }
    >
      <form id="holiday-form" onSubmit={submit} className="fm">
        <div className="fr" style={{ gridTemplateColumns: '70px 1fr' }}>
          <label className="k" htmlFor="hd-date">
            날짜<span className="req">*</span>
          </label>
          <input
            id="hd-date"
            className="in"
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>
        <div className="fr" style={{ gridTemplateColumns: '70px 1fr' }}>
          <label className="k" htmlFor="hd-name">
            이름<span className="req">*</span>
          </label>
          <input
            id="hd-name"
            className="in"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="예: 대체공휴일(개천절)"
          />
        </div>
        <div className="fr" style={{ gridTemplateColumns: '70px 1fr' }}>
          <span className="k">구분</span>
          <label className="ck">
            <input
              type="checkbox"
              checked={form.substitute}
              onChange={(e) => setForm((f) => ({ ...f, substitute: e.target.checked }))}
            />
            대체공휴일
          </label>
        </div>
        {error && (
          <p role="alert" style={{ margin: '4px 0 0', fontSize: 13, color: '#e03a3e' }}>
            {error}
          </p>
        )}
      </form>
    </DtModal>
  );
}

/** 공휴일 (P1 + 등록 팝업): 해마다 쉬는 날 목록 */
export default function HolidaysPage() {
  const can = useAuthStore((s) => s.can);
  const canCreate = can(MENU.HOLIDAY, 'C');
  const canDelete = can(MENU.HOLIDAY, 'D');

  const [year, setYear] = useState(new Date().getFullYear());
  const [holidays, setHolidays] = useState(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      setHolidays(await holidayApi.list(year));
    } catch {
      setError(true);
    }
  }, [year]);
  useEffect(() => {
    setHolidays(null);
    load();
  }, [load]);

  const remove = async (h) => {
    const ok = await confirm({
      title: `${h.date} ${h.name}을(를) 삭제할까요?`,
      description: '이미 계산된 연차 일수와 근태 판정은 바뀌지 않아요.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await holidayApi.remove(h.id);
      toast('공휴일을 삭제했어요');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            공휴일<span>{holidays ? `${holidays.length}일` : ''}</span>
          </h1>
          <div className="acts">
            <button type="button" className="b" onClick={() => setYear((y) => y - 1)} aria-label="이전 해">
              ‹
            </button>
            <b style={{ minWidth: 64, textAlign: 'center' }}>{year}년</b>
            <button type="button" className="b" onClick={() => setYear((y) => y + 1)} aria-label="다음 해">
              ›
            </button>
            {canCreate && (
              <button type="button" className="b p" onClick={() => setAdding(true)}>
                공휴일 등록
              </button>
            )}
          </div>
        </div>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          연차 일수 계산과 근태 판정에서 쉬는 날로 봅니다.
        </p>
        <div className="tbl" style={{ '--cols': '130px 70px minmax(0,1fr) 110px 60px' }}>
          <div className="tr th">
            <span>날짜</span>
            <span>요일</span>
            <span>이름</span>
            <span>구분</span>
            <span className="r" />
          </div>
          <DtState
            loading={!holidays && !error}
            error={error}
            onRetry={load}
            empty={holidays && holidays.length === 0}
            emptyText={`${year}년에 등록된 공휴일이 없어요`}
          >
            {(holidays || []).map((h) => (
              <div key={h.id} className="tr">
                <span className="m">{h.date.replaceAll('-', '.')}</span>
                <span className="m">{weekdayOf(h.date)}</span>
                <span className="ell">
                  <b>{h.name}</b>
                </span>
                <span>
                  <em className={`tag${h.substitute ? ' bl' : ''}`}>{h.substitute ? '대체공휴일' : '공휴일'}</em>
                </span>
                <span className="r">
                  {canDelete && (
                    <button type="button" className="b s" aria-label={`${h.name} 삭제`} onClick={() => remove(h)}>
                      삭제
                    </button>
                  )}
                </span>
              </div>
            ))}
          </DtState>
        </div>
      </main>
      {adding && (
        <HolidayModal
          year={year}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}
