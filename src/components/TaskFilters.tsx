import { Filter, ArrowUpDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type FilterType = 'all' | 'completed' | 'incomplete';
export type SortOrder = 'newest' | 'oldest';

interface TaskFiltersProps {
  filter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  sortOrder: SortOrder;
  onSortOrderChange: (order: SortOrder) => void;
}

export const TaskFilters = ({
  filter,
  onFilterChange,
  sortOrder,
  onSortOrderChange,
}: TaskFiltersProps) => {
  return (
    <div className="flex items-center justify-between gap-4 bg-card/40 rounded-xl px-4 py-2.5 border border-border/50">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">筛选:</span>
          <Select value={filter} onValueChange={(v) => onFilterChange(v as FilterType)}>
            <SelectTrigger className="h-7 w-[90px] text-xs border-none bg-background/60 focus:ring-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="completed">已完成</SelectItem>
              <SelectItem value="incomplete">未完成</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">排序:</span>
        <Select value={sortOrder} onValueChange={(v) => onSortOrderChange(v as SortOrder)}>
          <SelectTrigger className="h-7 w-[100px] text-xs border-none bg-background/60 focus:ring-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">最新优先</SelectItem>
            <SelectItem value="oldest">最早优先</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
