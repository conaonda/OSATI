import { X, Keyboard, Command } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useShortcuts, Shortcut } from '../context/ShortcutContext';
import { useEffect, useState } from 'react';

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

const STATIC_SHORTCUTS: Shortcut[] = [
  {
    id: 'global-help',
    keys: ['?'],
    description: 'open_help',
    action: () => {},
  },
  {
    id: 'global-search',
    keys: ['/'],
    description: 'focus_search',
    action: () => {},
  },
  {
    id: 'global-close',
    keys: ['Esc'],
    description: 'close_modal',
    action: () => {},
  }
];

export function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
  const { t } = useTranslation();
  const { shortcuts: registeredShortcuts } = useShortcuts([]);
  const [displayedShortcuts, setDisplayedShortcuts] = useState<Shortcut[]>([]);

  useEffect(() => {
    // Merge registered shortcuts with static ones, removing duplicates by ID
    const merged = [...STATIC_SHORTCUTS];
    
    registeredShortcuts.forEach(s => {
      // Avoid duplicates if IDs match
      if (!merged.some(m => m.id === s.id)) {
        merged.push(s);
      }
    });

    setDisplayedShortcuts(merged);
  }, [registeredShortcuts]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div 
        className="bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-[#333] rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-[#333]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <Keyboard size={24} className="text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                {t('keyboard_shortcuts')}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                {t('press_to_open') || 'Supercharge your workflow'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-[#333] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
          {displayedShortcuts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Command size={48} className="mx-auto mb-4 opacity-20" />
              <p>{t('no_shortcuts_found') || 'No shortcuts found'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2">
              {displayedShortcuts.map((shortcut) => (
                <div 
                  key={shortcut.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252525] border border-transparent hover:border-gray-200 dark:hover:border-[#333] transition-all group"
                >
                  <span className="text-sm text-gray-700 dark:text-gray-300 font-medium group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                    {/* Try to translate description, fallback to description text, fallback to ID */}
                    {shortcut.description ? t(shortcut.description) : shortcut.id}
                  </span>
                  <div className="flex gap-1.5">
                    {shortcut.keys.map((key, i) => (
                      <kbd 
                        key={i}
                        className="px-2.5 py-1 min-w-[1.5rem] text-center bg-gray-100 dark:bg-[#333] border border-gray-200 dark:border-[#444] rounded text-xs font-mono text-gray-700 dark:text-gray-200 shadow-sm group-hover:bg-gray-200 dark:group-hover:bg-[#444] group-hover:border-gray-300 dark:group-hover:border-[#555] group-hover:text-gray-900 dark:group-hover:text-white transition-colors"
                      >
                        {formatKey(key)}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-[#333] bg-gray-50 dark:bg-[#222]/50 text-center">
          <p className="text-xs text-gray-500">
            {t('shortcuts_footer') || 'Customize these in Settings'}
          </p>
        </div>
      </div>

      {/* Backdrop click handler */}
      <div className="absolute inset-0 -z-10" onClick={onClose} />
    </div>
  );
}

// Helper to make keys look nicer (e.g. 'Control' -> 'Ctrl', capitalized)
function formatKey(key: string): string {
  if (key === ' ') return 'Space';
  if (key === 'Control') return 'Ctrl';
  if (key === 'Escape') return 'Esc';
  // Capitalize first letter
  return key.charAt(0).toUpperCase() + key.slice(1);
}
