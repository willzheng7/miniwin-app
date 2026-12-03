import { useCallback, useEffect, useRef, useState } from 'react';

export type SoundName =
  | 'subtask-complete'
  | 'task-complete'
  | 'pomodoro-start'
  | 'pomodoro-end'
  | 'level-up'
  | 'achievement'
  | 'flow-pulse';

// Regular sound files (flow-pulse uses Web Audio API synthesis)
const SOUND_FILES: Record<Exclude<SoundName, 'flow-pulse'>, string> = {
  'subtask-complete': '/sounds/subtask-complete.mp3',
  'task-complete': '/sounds/task-complete.mp3',
  'pomodoro-start': '/sounds/pomodoro-start.mp3',
  'pomodoro-end': '/sounds/pomodoro-end.mp3',
  'level-up': '/sounds/level-up.mp3',
  'achievement': '/sounds/achievement.mp3',
};

const STORAGE_KEY = 'miniwin-sound-muted';

export interface UseSoundReturn {
  play: (soundName: SoundName) => void;
  muted: boolean;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  volume: number;
}

// Global audio cache to avoid re-loading
const audioCache: Map<Exclude<SoundName, 'flow-pulse'>, HTMLAudioElement> = new Map();

// Web Audio context for synthesized sounds
let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
};

// Synthesize flow-pulse sound using Web Audio API
const playFlowPulseSynth = (volume: number) => {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    // Create oscillator for a pleasant "ding" sound
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    // Rising tone - gives positive, uplifting feeling
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, now);
    oscillator.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
    
    // Quick fade out for a crisp sound
    gainNode.gain.setValueAtTime(volume * 0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    oscillator.start(now);
    oscillator.stop(now + 0.2);
    
    console.log('[Sound] Playing synthesized flow-pulse');
  } catch (err) {
    console.warn('[Sound] Failed to play flow-pulse:', err);
  }
};

export const useSound = (): UseSoundReturn => {
  const [muted, setMuted] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'true';
  });
  const [volume, setVolumeState] = useState(0.5);
  const hasInteracted = useRef(false);

  // Track user interaction for autoplay policy
  useEffect(() => {
    const handleInteraction = () => {
      hasInteracted.current = true;
    };

    document.addEventListener('click', handleInteraction, { once: true });
    document.addEventListener('keydown', handleInteraction, { once: true });
    document.addEventListener('touchstart', handleInteraction, { once: true });

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
      document.removeEventListener('touchstart', handleInteraction);
    };
  }, []);

  // Preload all sounds with error handling
  useEffect(() => {
    Object.entries(SOUND_FILES).forEach(([name, path]) => {
      const soundName = name as Exclude<SoundName, 'flow-pulse'>;
      if (!audioCache.has(soundName)) {
        const audio = new Audio(path);
        audio.preload = 'auto';
        audio.volume = volume;
        
        // Debug: track loading status
        audio.addEventListener('canplaythrough', () => {
          console.log('[Sound] Loaded:', name);
        });
        audio.addEventListener('error', (e) => {
          console.error('[Sound] Load error:', name, e);
        });
        
        audioCache.set(soundName, audio);
      }
    });
  }, [volume]);

  const play = useCallback(
    (soundName: SoundName) => {
      console.log('[Sound] Attempting to play:', soundName, 'muted:', muted);
      
      if (muted) {
        console.log('[Sound] Skipped - muted');
        return;
      }

      // Handle synthesized flow-pulse sound
      if (soundName === 'flow-pulse') {
        playFlowPulseSynth(volume);
        return;
      }

      const audio = audioCache.get(soundName);
      if (audio) {
        // Reset to start if already playing
        audio.currentTime = 0;
        audio.volume = volume;
        audio.play()
          .then(() => console.log('[Sound] Playing:', soundName))
          .catch((err) => console.warn('[Sound] Play failed:', soundName, err));
      } else {
        console.warn('[Sound] Audio not in cache:', soundName);
      }
    },
    [muted, volume]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const newValue = !prev;
      localStorage.setItem(STORAGE_KEY, String(newValue));
      return newValue;
    });
  }, []);

  const setVolume = useCallback((newVolume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, newVolume));
    setVolumeState(clampedVolume);
    // Update all cached audio elements
    audioCache.forEach((audio) => {
      audio.volume = clampedVolume;
    });
  }, []);

  return {
    play,
    muted,
    toggleMute,
    setVolume,
    volume,
  };
};
