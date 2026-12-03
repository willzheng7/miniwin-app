import { createContext, useContext, ReactNode } from 'react';
import { useSound, UseSoundReturn } from '@/hooks/useSound';

const SoundContext = createContext<UseSoundReturn | null>(null);

export const SoundProvider = ({ children }: { children: ReactNode }) => {
  const soundValue = useSound();
  return <SoundContext.Provider value={soundValue}>{children}</SoundContext.Provider>;
};

export const useSoundContext = (): UseSoundReturn => {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error('useSoundContext must be used within a SoundProvider');
  }
  return context;
};
