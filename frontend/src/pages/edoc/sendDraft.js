/** 문서 보내기 ↔ 미리보기가 같이 쓰는 입력값 (탭을 닫으면 사라짐) */
const KEY = 'workflow.edoc.send';

export function loadSendState() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
export function saveSendState(patch) {
  const next = { ...loadSendState(), ...patch };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 저장 공간이 없어도 화면은 동작 */
  }
  return next;
}
export function clearSendState() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
}

const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
export { won };

/** 받는 사람 한 명의 월 기본급: { value:number|null, hint } */
export function payOf(person, state) {
  const own = state.pays?.[person.name];
  if (own != null) return { value: own, hint: '이 문서에만' };
  if (state.payMode === 'SAME') return { value: state.samePay ?? null, hint: '모두 같게' };
  if (state.payMode === 'EXCEL') return { value: person.pay, hint: '엑셀' };
  if (state.payMode === 'HR') return { value: person.pay, hint: '인사 정보' };
  return { value: null, hint: '' };
}
