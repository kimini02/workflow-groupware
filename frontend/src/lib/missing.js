/** 실제 서버에 아직 없는 API(코드 없는 404)인지 */
export const isMissing = (err) => err?.response?.status === 404 && !err.response?.data?.code;
