import { ReactNode } from 'react';

interface PinnedHourBlockProps {
  children: ReactNode;
}

export const PinnedHourBlock = ({ children }: PinnedHourBlockProps) => {
  return (
    <div className="relative border-2 border-primary rounded-2xl bg-gradient-to-br from-primary/5 to-accent/10 ring-4 ring-primary/20 shadow-lg overflow-hidden mb-4">
      <div className="p-3">
        {children}
      </div>
    </div>
  );
};
