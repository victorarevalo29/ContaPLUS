import { useState } from 'react';
import { ChevronRight, GripVertical, Plus, Pencil, Trash2 } from 'lucide-react';

const TreeNode = ({ node, level, onToggle, onAdd, onEdit, onDelete, onReorder }) => {
  const [dragging, setDragging] = useState(false);

  const handleDragStart = (event) => {
    setDragging(true);
    event.dataTransfer.setData('text/plain', JSON.stringify(node));
  };

  const handleDrop = (event) => {
    setDragging(false);
    const data = event.dataTransfer.getData('text/plain');
    if (!data) return;
    const source = JSON.parse(data);
    onReorder?.(source, node);
  };

  return (
    <li
      className={`rounded-2xl border border-transparent p-2 transition ${dragging ? 'border-[var(--accent)]/40 bg-[var(--accent)]/10' : 'hover:border-white/10 hover:bg-white/5'}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setDragging(false)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onToggle(node.id)}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-200 transition hover:border-white/20 hover:text-white"
          aria-label="Expandir"
        >
          <ChevronRight className={`h-4 w-4 transition ${node.open ? 'rotate-90' : ''}`} />
        </button>
        <div className="flex flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-2">
          <GripVertical className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-white">{node.code} · {node.name}</span>
            <span className="text-xs text-slate-400">{node.type}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAdd(node)}
            className="rounded-xl border border-white/10 p-2 text-[var(--accent)] transition hover:border-[var(--accent)]/40"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(node)}
            className="rounded-xl border border-white/10 p-2 text-sky-300 transition hover:border-sky-500/40"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node)}
            className="rounded-xl border border-white/10 p-2 text-rose-400 transition hover:border-rose-400/40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {node.open && node.children?.length > 0 && (
        <ul className="ml-10 mt-2 border-l border-white/10 pl-4">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              onToggle={onToggle}
              onAdd={onAdd}
              onEdit={onEdit}
              onDelete={onDelete}
              onReorder={onReorder}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const AccountTree = ({ tree = [], onToggle, onAdd, onEdit, onDelete, onReorder }) => {
  return (
    <ul className="space-y-2">
      {tree.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          level={0}
          onToggle={onToggle}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
          onReorder={onReorder}
        />
      ))}
      {tree.length === 0 && <li className="text-xs text-slate-500">No hay cuentas registradas.</li>}
    </ul>
  );
};

export default AccountTree;
