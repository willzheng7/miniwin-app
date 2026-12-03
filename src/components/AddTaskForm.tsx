import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface AddTaskFormProps {
  onAdd: (title: string) => void;
}

export const AddTaskForm = ({ onAdd }: AddTaskFormProps) => {
  const [title, setTitle] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmit = () => {
    if (title.trim()) {
      onAdd(title.trim());
      setTitle('');
      setIsExpanded(false);
    }
  };

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="w-full py-4 border-2 border-dashed border-border rounded-xl flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-secondary/30 transition-all duration-200"
      >
        <Plus className="w-5 h-5" />
        <span>添加新目标</span>
      </button>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="你想完成什么？（例如：发布一个 TikTok 视频）"
        className="mb-3"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSubmit();
          if (e.key === 'Escape') {
            setIsExpanded(false);
            setTitle('');
          }
        }}
      />
      <div className="flex gap-2 justify-end">
        <Button
          variant="ghost"
          onClick={() => {
            setIsExpanded(false);
            setTitle('');
          }}
        >
          取消
        </Button>
        <Button onClick={handleSubmit} disabled={!title.trim()}>
          添加目标
        </Button>
      </div>
    </div>
  );
};
