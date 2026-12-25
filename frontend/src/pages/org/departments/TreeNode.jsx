/** 부서 트리 한 줄 (P2 왼쪽): 접기·펼치기 · 부서 이름 · 부서장 공석 표시 · 사원 수 */
export default function TreeNode({ node, depth, selectedId, collapsed, onSelect, onToggle }) {
  const hasChildren = node.children.length > 0;
  const open = !collapsed.has(node.id);
  const selected = node.id === selectedId;

  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? open : undefined}
      aria-selected={selected}
      style={{ listStyle: 'none' }}
    >
      <div
        className={`nd${selected ? ' on' : ''}`}
        style={{ paddingLeft: 8 + depth * 18 }}
        onClick={() => onSelect(node.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onSelect(node.id)}
      >
        {hasChildren ? (
          <button
            type="button"
            className="tg"
            aria-label={`${node.name} ${open ? '접기' : '펼치기'}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(node.id);
            }}
          >
            {open ? '▼' : '▶'}
          </button>
        ) : (
          <span className="sp" />
        )}
        <span className="nm">{node.name}</span>
        {!node.head && <span className="vc">부서장 공석</span>}
        <span className="ct">{node.totalMemberCount}</span>
      </div>
      {hasChildren && open && (
        <ul role="group" style={{ margin: 0, padding: 0 }}>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              collapsed={collapsed}
              onSelect={onSelect}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
