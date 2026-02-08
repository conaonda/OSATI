import { createContext, useContext, useEffect, useState, useCallback, ReactNode, useRef } from 'react';

export interface Shortcut {
  id: string;
  keys: string[]; // e.g., ['Ctrl', 's'], ['Enter'], ['Shift', '?']
  action: (e: KeyboardEvent) => void;
  description?: string;
  disabled?: boolean;
  preventDefault?: boolean; // Defaults to true
}

interface ShortcutContextType {
  registerShortcut: (shortcut: Shortcut) => void;
  unregisterShortcut: (id: string) => void;
  shortcuts: Shortcut[];
}

const ShortcutContext = createContext<ShortcutContextType | undefined>(undefined);

export function ShortcutProvider({ children }: { children: ReactNode }) {
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([]);

  const registerShortcut = useCallback((shortcut: Shortcut) => {
    setShortcuts(prev => {
      // Prevent duplicate registrations by ID
      if (prev.some(s => s.id === shortcut.id)) {
        // Optional: Update existing shortcut? For now, ignore or overwrite. 
        // Let's overwrite to allow updates.
        return prev.map(s => s.id === shortcut.id ? shortcut : s);
      }
      return [...prev, shortcut];
    });
  }, []);

  const unregisterShortcut = useCallback((id: string) => {
    setShortcuts(prev => prev.filter(s => s.id !== id));
  }, []);

  const shortcutsRef = useRef(shortcuts);

  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  const isInputActive = useCallback(() => {
    const activeElement = document.activeElement as HTMLElement;
    return (
      activeElement &&
      (activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.isContentEditable)
    );
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Requirement: Prevent shortcuts when focus is in an input field 
      // (unless specific key like 'Enter' or 'Esc')
      if (isInputActive()) {
        if (!['Enter', 'Escape'].includes(e.key)) {
          return;
        }
      }

      // Find matching shortcut
      const match = shortcutsRef.current.find(s => {
        if (s.disabled) return false;

        // Check modifiers
        const hasCtrl = s.keys.includes('Ctrl') || s.keys.includes('Control');
        const hasMeta = s.keys.includes('Meta') || s.keys.includes('Cmd') || s.keys.includes('Command');
        const hasShift = s.keys.includes('Shift');
        const hasAlt = s.keys.includes('Alt');

        if (e.ctrlKey !== hasCtrl) return false;
        if (e.metaKey !== hasMeta) return false;
        if (e.altKey !== hasAlt) return false;

        // Main key logic
        const MODIFIER_NAMES = ['Ctrl', 'Control', 'Meta', 'Cmd', 'Command', 'Shift', 'Alt', 'Option'];
        const mainKey = s.keys.find(k => !MODIFIER_NAMES.includes(k));

        if (!mainKey) return false;

        // Debug: Log key matching
        // console.log(`Matching: ${e.key} against ${mainKey}`);

        // 1. Exact match (case sensitive, includes special chars like '?')
        if (e.key === mainKey) return true;

        // 2. Case-insensitive match, but must respect Shift requirement
        if (e.key.toLowerCase() === mainKey.toLowerCase()) {
          return e.shiftKey === hasShift;
        }

        return false;
      });

      if (match) {
        if (match.preventDefault !== false) {
          e.preventDefault();
        }
        match.action(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInputActive]);

  return (
    <ShortcutContext.Provider value={{ registerShortcut, unregisterShortcut, shortcuts }}>
      {children}
    </ShortcutContext.Provider>
  );
}

export function useShortcuts(localShortcuts: Shortcut[] = []) {
  const context = useContext(ShortcutContext);
  if (context === undefined) {
    throw new Error('useShortcuts must be used within a ShortcutProvider');
  }

  // Use a ref to keep track of registered IDs to cleanup properly 
  // even if the component unmounts or localShortcuts changes.
  const registeredIds = useRef<string[]>([]);

  useEffect(() => {
    if (localShortcuts.length === 0) return;

    // Register all
    localShortcuts.forEach(shortcut => {
      context.registerShortcut(shortcut);
      if (!registeredIds.current.includes(shortcut.id)) {
        registeredIds.current.push(shortcut.id);
      }
    });

    // Cleanup function
    return () => {
      localShortcuts.forEach(shortcut => {
        context.unregisterShortcut(shortcut.id);
      });
      registeredIds.current = [];
    };
  }, [localShortcuts, context]); // Warning: If localShortcuts is a new array every render, this will thrash.

  return context;
}
