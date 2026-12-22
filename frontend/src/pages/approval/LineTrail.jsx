/** 결재선 한 줄 (시안 ⑦-2b·2d): ✓ 강태오 › 나 › 인사팀. 결재 문서마다 목업/서버가 lineNames 를 줍니다. */
export default function LineTrail({ line }) {
  if (!line || line.length === 0) return <span className="ln" />;
  return (
    <span className="ln">
      {line.map((s, i) => {
        const cls =
          s.status === 'DONE' ? 'ok' : s.status === 'REJECTED' ? 'no3' : s.status === 'CURRENT' && s.me ? 'me2' : 'wt';
        const text = s.status === 'DONE' ? `✓ ${s.label}` : s.status === 'REJECTED' ? `✕ ${s.label}` : s.label;
        return (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 && <i>›</i>}
            <span className={cls}>{text}</span>
          </span>
        );
      })}
    </span>
  );
}
