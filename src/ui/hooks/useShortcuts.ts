import { useEffect } from 'react';

export interface ShortcutHandlers {
  onTogglePlay: () => void;
  onPrevSection: () => void;
  onNextSection: () => void;
  onRestartSection: () => void;
  disabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Listens for keyboard and standard Bluetooth page-turner pedal events
 * (Space, ArrowLeft/Right, PageUp/PageDown, R) when the app has focus.
 */
export function useShortcuts({
  onTogglePlay,
  onPrevSection,
  onNextSection,
  onRestartSection,
  disabled = false,
}: ShortcutHandlers): void {
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.code) {
        case 'Space':
        case 'Enter':
          event.preventDefault();
          onTogglePlay();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault();
          onPrevSection();
          break;
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault();
          onNextSection();
          break;
        case 'KeyR':
          event.preventDefault();
          onRestartSection();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onTogglePlay, onPrevSection, onNextSection, onRestartSection, disabled]);
}
