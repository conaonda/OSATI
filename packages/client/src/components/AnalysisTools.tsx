import { useTranslation } from 'react-i18next';
import { Activity, SplitSquareHorizontal, Ban, Layers } from 'lucide-react';

export type AnalysisMode = 'none' | 'ndvi' | 'swipe' | 'difference';

interface AnalysisToolsProps {
  mode: AnalysisMode;
  setMode: (mode: AnalysisMode) => void;
  comparisonUrl: string;
  setComparisonUrl: (url: string) => void;
}

export function AnalysisTools({ mode, setMode, comparisonUrl, setComparisonUrl }: AnalysisToolsProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-6">
      {/* Mode Selection */}
      <div>
        <label className="block mb-3 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          {t('select_mode')}
        </label>
        <div className="grid grid-cols-4 gap-2">
          <button
            onClick={() => setMode('none')}
            title={t('none')}
            className={`p-3 rounded border flex flex-col items-center gap-2 transition-all ${
              mode === 'none' 
                ? 'bg-blue-600/20 border-blue-500 text-blue-400' 
                : 'bg-gray-100 dark:bg-[#222] border-gray-200 dark:border-[#333] text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <Ban size={20} />
            <span className="text-[9px] font-medium uppercase">{t('none')}</span>
          </button>
          
          <button
            onClick={() => setMode('ndvi')}
            title="NDVI"
            className={`p-3 rounded border flex flex-col items-center gap-2 transition-all ${
              mode === 'ndvi' 
                ? 'bg-green-600/20 border-green-500 text-green-400' 
                : 'bg-gray-100 dark:bg-[#222] border-gray-200 dark:border-[#333] text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <Activity size={20} />
            <span className="text-[9px] font-medium uppercase">{t('ndvi')}</span>
          </button>

          <button
            onClick={() => setMode('swipe')}
            title={t('swipe')}
            className={`p-3 rounded border flex flex-col items-center gap-2 transition-all ${
              mode === 'swipe' 
                ? 'bg-purple-600/20 border-purple-500 text-purple-400' 
                : 'bg-gray-100 dark:bg-[#222] border-gray-200 dark:border-[#333] text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <SplitSquareHorizontal size={20} />
            <span className="text-[9px] font-medium uppercase">{t('swipe')}</span>
          </button>

          <button
            onClick={() => setMode('difference')}
            title={t('diff')}
            className={`p-3 rounded border flex flex-col items-center gap-2 transition-all ${
              mode === 'difference' 
                ? 'bg-red-600/20 border-red-500 text-red-400' 
                : 'bg-gray-100 dark:bg-[#222] border-gray-200 dark:border-[#333] text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <Layers size={20} />
            <span className="text-[9px] font-medium uppercase">{t('diff')}</span>
          </button>
        </div>
      </div>

      {/* Mode Specific Controls */}
      {mode === 'ndvi' && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <label className="block mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {t('legend_ndvi')}
          </label>
          <div className="h-4 w-full rounded-sm bg-gradient-to-r from-blue-500 via-cyan-400 via-yellow-300 to-green-500 mb-1" />
          <div className="flex justify-between text-[10px] text-gray-500 font-mono">
            <span>-1.0</span>
            <span>0.0</span>
            <span>+1.0</span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
            {t('ndvi_description')}
          </div>
        </div>
      )}

      {mode === 'swipe' && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <label className="block mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {t('compare_image')}
          </label>
          <input 
            type="text" 
            value={comparisonUrl}
            onChange={(e) => setComparisonUrl(e.target.value)}
            placeholder={t('paste_cog_url')}
            className="w-full p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-gray-900 dark:text-white text-xs focus:border-purple-500 outline-none transition-colors"
          />
          <div className="mt-2 text-[11px] text-gray-500 italic">
            {t('swipe_tip')}
          </div>
        </div>
      )}

      {mode === 'difference' && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <label className="block mb-2 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            {t('difference_analysis')}
          </label>
          <input 
            type="text" 
            value={comparisonUrl}
            onChange={(e) => setComparisonUrl(e.target.value)}
            placeholder={t('paste_cog_url')}
            className="w-full p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-gray-900 dark:text-white text-xs focus:border-red-500 outline-none transition-colors"
          />
          <div className="mt-2 text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
            {t('difference_tip')}
          </div>
        </div>
      )}
    </div>
  );
}
