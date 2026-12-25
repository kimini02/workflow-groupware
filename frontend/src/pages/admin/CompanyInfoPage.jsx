import { useEffect, useRef, useState } from 'react';
import { companyApi } from '@/api/adminRules';
import { getErrorMessage } from '@/lib/errors';
import { isMissing } from '@/lib/missing';
import { toast } from '@/lib/toast';
import { DtError, DtSkeleton, DtSoon } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const MAX_LOGO = 512 * 1024;

/** 회사 정보 (P3, 한 쪽): 회사 이름 · 대표 · 로고 · 주소 */
export default function CompanyInfoPage() {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    setState('loading');
    try {
      const r = await companyApi.info();
      setSaved(r);
      setForm({ ...r });
      setState('ok');
    } catch (err) {
      setState(isMissing(err) ? 'missing' : 'error');
    }
  };
  useEffect(() => {
    load();
  }, []);

  if (state === 'missing')
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtSoon />
        </main>
      </div>
    );

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const changed = saved && form && ['name', 'ceo', 'address', 'logo'].some((k) => (saved[k] || '') !== (form[k] || ''));
  const ok = form && form.name.trim() && form.ceo.trim();

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml)$/.test(file.type)) return toast('PNG, JPG, SVG 그림만 올릴 수 있어요');
    if (file.size > MAX_LOGO) return toast('로고는 512KB 이하로 올려 주세요');
    const reader = new FileReader();
    reader.onload = () => set('logo', reader.result);
    reader.readAsDataURL(file);
  };
  const save = async () => {
    if (!changed || !ok || busy) return;
    setBusy(true);
    try {
      const r = await companyApi.saveInfo({
        ...form,
        name: form.name.trim(),
        ceo: form.ceo.trim(),
        address: (form.address || '').trim(),
      });
      setSaved(r);
      setForm({ ...r });
      toast('회사 정보를 저장했어요');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>회사 정보</h1>
        </div>
        {state === 'error' && <DtError onRetry={load} />}
        {state === 'loading' && <DtSkeleton rows={4} />}
        {state === 'ok' && form && (
          <>
            <div className="fm" style={{ maxWidth: 720 }}>
              <div className="fr">
                <label className="k" htmlFor="ci-name">
                  회사 이름<span className="req">*</span>
                </label>
                <div>
                  <input
                    id="ci-name"
                    className="in"
                    maxLength={100}
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                  />
                  <p className="hp">문서와 결재선에 표시됩니다.</p>
                </div>
              </div>
              <div className="fr">
                <label className="k" htmlFor="ci-ceo">
                  대표자<span className="req">*</span>
                </label>
                <input
                  id="ci-ceo"
                  className="in w1"
                  maxLength={50}
                  value={form.ceo}
                  onChange={(e) => set('ceo', e.target.value)}
                />
              </div>
              <div className="fr">
                <span className="k">로고</span>
                <div>
                  <div className="logo">
                    <span className="bx">{form.logo ? <img src={form.logo} alt="회사 로고" /> : '없음'}</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="b" onClick={() => fileRef.current?.click()}>
                        그림 올리기
                      </button>
                      {form.logo && (
                        <button type="button" className="b" onClick={() => set('logo', null)}>
                          지우기
                        </button>
                      )}
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      hidden
                      onChange={pickLogo}
                    />
                  </div>
                  <p className="hp">PNG·JPG·SVG, 512KB 이하. 로그인 화면과 전자문서에 쓰입니다.</p>
                </div>
              </div>
              <div className="fr">
                <label className="k" htmlFor="ci-addr">
                  주소
                </label>
                <input
                  id="ci-addr"
                  className="in"
                  maxLength={200}
                  value={form.address || ''}
                  onChange={(e) => set('address', e.target.value)}
                />
              </div>
            </div>
            <div className="btm" style={{ maxWidth: 720 }}>
              <button type="button" className="b l" disabled={!changed} onClick={() => setForm({ ...saved })}>
                되돌리기
              </button>
              <button
                type="button"
                className={`b p l${changed && ok && !busy ? '' : ' off'}`}
                disabled={!changed || !ok || busy}
                onClick={save}
              >
                저장
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
