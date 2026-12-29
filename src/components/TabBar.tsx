import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { EditorFile, basename } from '@/utils/fileHelpers';
import FileIcon from './FileIcon';
import ContextMenu, { MenuState, longPressHandlers } from './ContextMenu';
import { DndContext, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'motion/react';
import { useT } from '@/utils/i18n';

interface TabBarProps {
  files: EditorFile[]; // open files only
  activeFileId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void; // closes the tab, does NOT delete the file
  onNew: () => void;
  onReorder: (ids: string[]) => void;
  onCloseOthers: (id: string) => void;
  onDuplicate: (id: string) => void;
  onToast: (msg: string) => void;
}

function SortableTab({
  file, isActive, onSelect, onClose, onMenu,
}: {
  file: EditorFile;
  isActive: boolean;
  onSelect: () => void;
  onClose: () => void;
  onMenu: (x: number, y: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: file.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      title={file.name}
      className={[
        'group relative flex min-w-[96px] max-w-[180px] shrink-0 touch-none items-center gap-1.5 rounded-t-lg px-2.5 text-sm transition-colors',
        isActive
          ? 'bg-[var(--volc-bg-light)] font-medium text-[#26251e] dark:bg-[var(--volc-bg-dark)] dark:text-[#eceade]'
          : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5',
        isDragging ? 'z-10 opacity-80 shadow-lg' : '',
      ].join(' ')}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onMenu(e.clientX, e.clientY); }}
      {...longPressHandlers(onMenu)}
      {...attributes}
      {...listeners}
    >
      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-1.5 py-2 text-left">
        <FileIcon name={file.name} size={16} />
        <span className="truncate">{basename(file.name)}</span>
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded opacity-60 transition-opacity hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
        aria-label={`关闭 ${basename(file.name)} 标签（不删除文件）`}
        title="关闭标签（不删除文件）"
      >
        <X size={13} />
      </button>
      {isActive && (
        <motion.span
          layoutId="tab-indicator"
          className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--volc-blue)]"
          transition={{ type: 'spring', stiffness: 500, damping: 38 }}
        />
      )}
    </div>
  );
}

export default function TabBar({ files, activeFileId, onSelect, onClose, onNew, onReorder, onCloseOthers, onDuplicate, onToast }: TabBarProps) {
  const t = useT();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = files.map((f) => f.id);
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };

  const tabMenu = (file: EditorFile, x: number, y: number) =>
    setMenu({
      x, y,
      items: [
        { label: t('closeTab'), run: () => onClose(file.id) },
        { label: t('closeOthers'), run: () => onCloseOthers(file.id) },
        { separator: true, label: '', run: () => {} },
        { label: t('duplicate'), run: () => onDuplicate(file.id) },
        {
          label: t('copyPath'),
          run: () => { void navigator.clipboard.writeText(file.name).then(() => onToast('已复制路径')); },
        },
        { separator: true, label: '', run: () => {} },
        { label: t('newFile'), run: onNew },
      ],
    });

  return (
    <div className="flex h-11 shrink-0 items-stretch gap-0.5 overflow-x-auto border-b border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-1 [scrollbar-width:none] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)] [&::-webkit-scrollbar]:hidden">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={files.map((f) => f.id)} strategy={horizontalListSortingStrategy}>
          {files.map((file) => (
            <SortableTab
              key={file.id}
              file={file}
              isActive={file.id === activeFileId}
              onSelect={() => onSelect(file.id)}
              onClose={() => onClose(file.id)}
              onMenu={(x, y) => tabMenu(file, x, y)}
            />
          ))}
        </SortableContext>
      </DndContext>
      <button
        onClick={onNew}
        className="flex w-10 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-[var(--volc-blue)] dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
        aria-label="新建文件"
      >
        <Plus size={18} />
      </button>
      {menu && <ContextMenu menu={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
