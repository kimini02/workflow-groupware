import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { calendarApi, scheduleApi } from '@/api/calendar';
import { useAuthStore } from '@/store/authStore';
import { useCalendarFilterStore } from '@/store/calendarFilterStore';
import { monthLabel, shiftDate, shiftMonth, thisMonth, todayLocal } from '@/lib/attendance';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Button, Field, Input, Modal, PageLoader, Segmented } from '@/components/ui';
import '@/pages/design/ToneCalendar.css';

/*
 * 캘린더 (시안 ⑦-4): 내 일정·팀 일정·회사 일정·공휴일을 한 달력에 모아 보여 줍니다.
 * - GET /calendar/schedule 이 있으면 그것을 쓰고, 없는 서버(404)는 기존 GET /calendar/events(내 승인 휴가·특근)로 대신합니다.
 * - 왼쪽 메뉴의 켜고 끄기는 calendarFilterStore (내 일정 / 팀 일정 / 회사 일정·공휴일)
 */

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const KIND_FILTER = { me: 'mine', wait: 'mine', team: 'team', company: 'company', holiday: 'company' };
const KIND_CLASS = { me: 'me', wait: 'wait', team: 'team', company: '', holiday: 'hol' };

const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const dayNo = (date) => Number(date.slice(8, 10));
const sundayOf = (date) => shiftDate(date, -weekdayOf(date));
const eachDay = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = shiftDate(d, 1)) out.push(d);
  return out;
};
const dotMd = (date) => `${Number(date.slice(5, 7))}.${dayNo(date)}`;

/** 서버에 /calendar/schedule 이 없을 때: 기존 승인 휴가·특근만으로 같은 모양을 만듭니다. */
async function fallbackItems(from, to) {
  const months = new Set([from.slice(0, 7), to.slice(0, 7)]);
  const lists = await Promise.all(
    [...months].map((m) => calendarApi.events(Number(m.slice(0, 4)), Number(m.slice(5, 7))).catch(() => [])),
  );
  return lists.flat().map((e) => ({
    id: `e${e.eventId}-${e.type}`,
    kind: 'me',
    title: e.type === 'OVERTIME' ? e.title.replace(' - ', ' · ') : `내 ${e.title.split(' - ')[1] || '연차'}`,
    start: e.start.slice(0, 10),
    end: e.end.slice(0, 10),
    time: e.type === 'OVERTIME' ? e.start.slice(11, 16) : null,
  }));
}

/** 그날 칸에 넣을 일정 (여러 날 일정이 앞에 오게 정렬 → 칸마다 줄이 어긋나지 않음) */
function cellItems(items, date) {
  const rank = (i) => (i.end > i.start ? 0 : i.time ? 1 : 2);
  return items
    .filter((i) => i.start <= date && i.end >= date)
    .sort((a, b) => rank(a) - rank(b) || (a.time || '').localeCompare(b.time || '') || a.start.localeCompare(b.start));
}

function Cell({ date, month, today, items, holiday, showAll }) {
  const dow = weekdayOf(date);
  const out = !date.startsWith(month);
  const cls = [
    dow === 0 ? 'sun' : dow === 6 ? 'sat' : '',
    out ? 'gh' : '',
    date === today ? 'today' : '',
    holiday ? 'hol' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const list = cellItems(items, date);
  const shown = showAll ? list : list.slice(0, 2);
  return (
    <div className={`cell ${cls}`} style={showAll ? { height: 'auto', minHeight: 300 } : undefined}>
      <span className="n">{dayNo(date)}</span>
      {shown.map((i) => {
        const multi = i.end > i.start;
        const pos = !multi ? '' : date === i.start ? 'l' : date === i.end ? 'r' : 'm';
        // 여러 날 일정은 첫날에만 글자를 보여 줌 (시안: 이어지는 칸은 글자 없는 막대)
        const text = pos === 'r' || pos === 'm' ? '' : i.title;
        return (
          <span
            key={`${i.id}-${date}`}
            className={`ev ${KIND_CLASS[i.kind]} ${pos}`.trim()}
            title={i.fullTitle || i.title}
          >
            {i.time && pos !== 'r' && <small>{i.time}</small>}
            {text}
          </span>
        );
      })}
      {!showAll && list.length > 2 && <span className="more">+{list.length - 2}개 더</span>}
    </div>
  );
}

function NewEventModal({ open, onClose, defaultDate, onCreated, canTeam }) {
  const [form, setForm] = useState({ title: '', date: defaultDate, time: '', place: '', scope: 'ME' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) setForm({ title: '', date: defaultDate, time: '', place: '', scope: 'ME' });
  }, [open, defaultDate]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await scheduleApi.create({ ...form, time: form.time || null, place: form.place || null });
      toast.success('일정을 등록했어요.');
      onCreated();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="일정 등록"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            닫기
          </Button>
          <Button loading={busy} disabled={!form.title.trim() || !form.date} onClick={submit}>
            등록
          </Button>
        </>
      }
    >
      <div className="space-y-4 px-6 py-4">
        <Field label="일정 이름" htmlFor="cal-title" required>
          <Input id="cal-title" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={100} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="날짜" htmlFor="cal-date" required>
            <Input id="cal-date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="시간" htmlFor="cal-time">
            <Input id="cal-time" type="time" value={form.time} onChange={(e) => set('time', e.target.value)} />
          </Field>
        </div>
        <Field label="장소" htmlFor="cal-place">
          <Input id="cal-place" value={form.place} onChange={(e) => set('place', e.target.value)} />
        </Field>
        {canTeam && (
          <Field label="보이는 사람">
            <Segmented
              value={form.scope}
              onChange={(v) => set('scope', v)}
              options={[
                { value: 'ME', label: '나만' },
                { value: 'TEAM', label: '우리 팀' },
              ]}
            />
          </Field>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-red-600">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

export default function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const filters = useCalendarFilterStore();
  const setTeamName = useCalendarFilterStore((s) => s.setTeamName);
  const me = useAuthStore((s) => s.user);
  const today = todayLocal();
  const [view, setView] = useState('월');
  const [month, setMonth] = useState(thisMonth());
  const [anchor, setAnchor] = useState(today); // 주·목록 보기의 기준 날짜
  const [data, setData] = useState(null);
  const [reload, setReload] = useState(0);
  const newOpen = params.get('new') === '1';

  // 불러올 구간: 달력 칸 전체 + 오늘부터 60일(오른쪽 '회사 일정')
  const gridFrom = sundayOf(`${month}-01`);
  const last = `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()).padStart(2, '0')}`;
  const gridTo = shiftDate(sundayOf(last), 6);
  const from = gridFrom < today ? gridFrom : today;
  const upTo = shiftDate(today, 60);
  const to = gridTo > upTo ? gridTo : upTo;

  useEffect(() => {
    let alive = true;
    setData(null);
    scheduleApi
      .list(from, to)
      .catch(async (err) => {
        if (err?.response?.status && err.response.status !== 404) throw err;
        return { teamName: null, items: await fallbackItems(from, to) };
      })
      .then((r) => alive && setData({ ...r, error: '' }))
      .catch((err) => alive && setData({ teamName: null, items: [], error: getErrorMessage(err) }));
    return () => {
      alive = false;
    };
  }, [from, to, reload]);

  useEffect(() => {
    setTeamName(data?.teamName || me?.department?.name || '');
  }, [data, me, setTeamName]);

  const items = useMemo(() => (data?.items || []).filter((i) => filters[KIND_FILTER[i.kind]]), [data, filters]);
  const holidays = useMemo(
    () => new Set((data?.items || []).filter((i) => i.kind === 'holiday').map((i) => i.start)),
    [data],
  );

  const goMonth = (n) => {
    const next = shiftMonth(month, n);
    setMonth(next);
    setAnchor(`${next}-01`);
  };
  const goWeek = (n) => {
    const next = shiftDate(anchor, 7 * n);
    setAnchor(next);
    setMonth(next.slice(0, 7));
  };
  const goToday = () => {
    setMonth(thisMonth());
    setAnchor(today);
  };
  const step = (n) => (view === '월' ? goMonth(n) : goWeek(n));

  const gridDays = eachDay(gridFrom, gridTo);
  const weekDays = eachDay(sundayOf(anchor), shiftDate(sundayOf(anchor), 6));

  // 오른쪽 '이번 주' (월요일 시작 7일)
  const monday = shiftDate(today, -((weekdayOf(today) + 6) % 7));
  const thisWeek = eachDay(monday, shiftDate(monday, 6));
  const weekRows = thisWeek
    .map((date) => {
      const rows = items.filter(
        (i) =>
          i.kind !== 'company' &&
          (i.start === date || (i.start < monday && date === monday && i.end >= monday)) &&
          i.end >= date,
      );
      return { date, rows };
    })
    .filter((d) => d.rows.length || d.date === today);
  const upcoming = items
    .filter(
      (i) =>
        (i.kind === 'company' || (i.kind === 'holiday' && i.start.slice(0, 7) === today.slice(0, 7))) &&
        !i.unlisted &&
        i.start >= today,
    )
    .sort((a, b) => a.start.localeCompare(b.start) || (a.time || '').localeCompare(b.time || ''))
    .slice(0, 4);

  const periodText = (i) => {
    if (i.end > i.start) return ` · ${dayNo(i.start)}일~${dayNo(i.end)}일`;
    return '';
  };
  const detailOf = (i) =>
    [i.place, i.repeat].filter(Boolean).join(' · ') ||
    (i.status ? `${i.status}${i.approver ? ` · ${i.approver}` : ''}` : '');

  const listDays = view === '목록' ? eachDay(`${month}-01`, last) : [];

  return (
    <div className="pg-ToneCalendar pg-root">
      <main className="main">
        <div className="tt">
          <h1>{monthLabel(month)}</h1>
          <div className="arw">
            <span onClick={() => step(-1)} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
              <svg className="i" viewBox="0 0 24 24" aria-label="이전" style={{ width: '16px', height: '16px' }}>
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
            <span onClick={() => step(1)} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
              <svg className="i" viewBox="0 0 24 24" aria-label="다음" style={{ width: '16px', height: '16px' }}>
                <path d="M9 6l6 6-6 6" />
              </svg>
            </span>
          </div>
          <span className="btn-s" role="button" tabIndex={0} onClick={goToday} style={{ cursor: 'pointer' }}>
            오늘
          </span>
          <div className="tg">
            {['월', '주', '목록'].map((v) => (
              <span
                key={v}
                className={v === view ? 'on' : undefined}
                onClick={() => setView(v)}
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer' }}
              >
                {v}
              </span>
            ))}
          </div>
        </div>
        <div className="body">
          <section>
            {!data && <PageLoader />}
            {data?.error && <p className="none">{data.error}</p>}
            {data && view !== '목록' && (
              <div className="cal">
                {WD.map((w, i) => (
                  <span
                    key={w}
                    className="w"
                    style={i === 0 ? { color: '#e03a3e' } : i === 6 ? { color: '#2f6fd0' } : undefined}
                  >
                    {w}
                  </span>
                ))}
                {(view === '월' ? gridDays : weekDays).map((date) => (
                  <Cell
                    key={date}
                    date={date}
                    month={view === '월' ? month : anchor.slice(0, 7)}
                    today={today}
                    items={items}
                    holiday={holidays.has(date)}
                    showAll={view === '주'}
                  />
                ))}
              </div>
            )}
            {data && view === '목록' && (
              <div>
                {listDays.map((date) => {
                  const rows = cellItems(items, date);
                  if (!rows.length) return null;
                  return (
                    <div key={date} className={`day${date === today ? ' now' : ''}`}>
                      <div className="d">
                        {WD[weekdayOf(date)]}
                        <b>{dayNo(date)}</b>
                      </div>
                      <div>
                        {rows.map((i) => (
                          <div key={`${i.id}-${date}`} className="it">
                            {i.time ? `${i.time} ` : ''}
                            {i.fullTitle || i.title}
                            {periodText(i)}
                            {detailOf(i) && <small>{detailOf(i)}</small>}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {!listDays.some((d) => cellItems(items, d).length) && <p className="none">이 달에는 일정이 없어요.</p>}
              </div>
            )}
          </section>
          <div className="vl" />
          <aside className="rc">
            <h4>
              이번 주
              <span>
                {dotMd(monday)} – {dotMd(thisWeek[6])}
              </span>
            </h4>
            <div style={{ marginTop: '6px' }}>
              {weekRows.map(({ date, rows }) => (
                <div key={date} className={`day${date === today ? ' now' : ''}`}>
                  <div className="d">
                    {WD[weekdayOf(date)]}
                    <b>{dayNo(date)}</b>
                  </div>
                  {rows.length ? (
                    <div>
                      {rows.map((i) => (
                        <div key={i.id} className="it">
                          {i.time ? `${i.time} ` : ''}
                          {i.fullTitle || i.title}
                          {periodText(i)}
                          {detailOf(i) && <small>{detailOf(i)}</small>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="none">오늘 일정 없음</div>
                  )}
                </div>
              ))}
            </div>
            <div className="hr" />
            <h4>회사 일정</h4>
            <div style={{ marginTop: '6px' }}>
              {upcoming.map((i) => (
                <div key={i.id} className="co">
                  {i.fullTitle || i.title}
                  {i.time ? ` ${i.time}` : ''}
                  {i.place ? ` · ${i.place}` : ''}
                  <span>
                    {dotMd(i.start)} ({WD[weekdayOf(i.start)]})
                  </span>
                </div>
              ))}
              {data && !upcoming.length && <p className="none">예정된 회사 일정이 없어요.</p>}
            </div>
          </aside>
        </div>
      </main>
      <NewEventModal
        open={newOpen}
        onClose={() => {
          setParams({}, { replace: true });
        }}
        defaultDate={today}
        canTeam
        onCreated={() => {
          setParams({}, { replace: true });
          setReload((n) => n + 1);
        }}
      />
    </div>
  );
}
