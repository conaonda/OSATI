import { useState, useMemo, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sidebar } from './components/Sidebar';
import { MapComponent } from './components/MapComponent';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ShortcutProvider, useShortcuts } from './context/ShortcutContext';
import { KeyboardShortcutsHelp } from './components/KeyboardShortcutsHelp';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { PublicCollection } from './pages/PublicCollection';

function Home() {
  const { t } = useTranslation();
  const [cogUrl, setCogUrl] = useState<string | null>(null);
  const [activeImageId, setActiveImageId] = useState<number | undefined>(undefined);
  const [opacity, setOpacity] = useState(1);
  const [vizParams, setVizParams] = useState({
    min: 0,
    max: 255, 
    bands: [1, 2, 3] 
  });

  // Analysis States
  const [analysisMode, setAnalysisMode] = useState<'none' | 'ndvi' | 'swipe' | 'difference'>('none');
  const [cogUrlCompare, setCogUrlCompare] = useState<string | null>(null);
  
  // Refresh trigger for annotations
  const [, setAnnotationRefreshKey] = useState(0);
  const refreshAnnotations = useCallback(() => setAnnotationRefreshKey(prev => prev + 1), []);

  // AOI (Area of Interest) bbox 상태: 지도에서 그린 영역
  const [aoiBbox, setAoiBbox] = useState<string | undefined>(undefined);
  // 지도에서 AOI를 지우기 위한 트리거 상태
  const [clearAoiTrigger, setClearAoiTrigger] = useState(false);

  const handleSelectImage = useCallback((url: string, id?: number) => {
    setCogUrl(url);
    setActiveImageId(id);
  }, []);

  // AOI 설정 콜백: geometry를 bbox 문자열로 변환
  const handleAoiDrawn = useCallback((bbox: string) => {
    setAoiBbox(bbox);
    setClearAoiTrigger(false); // AOI가 그려지면 clear 트리거 리셋
  }, []);

  // AOI 초기화 (상태 + 지도에서 삭제)
  const handleClearAoi = useCallback(() => {
    setAoiBbox(undefined);
    setClearAoiTrigger(true); // 지도에서 AOI 삭제 트리거
  }, []);

  // 지도에서 AOI 삭제 완료 시 트리거 리셋
  const handleClearAoiComplete = useCallback(() => {
    setClearAoiTrigger(false);
  }, []);

  return (
    <div className="flex w-screen h-screen bg-white dark:bg-black transition-colors duration-300">
      <Sidebar 
        vizParams={vizParams} 
        setVizParams={setVizParams}
        opacity={opacity}
        setOpacity={setOpacity}
        onSelectImage={handleSelectImage}
        activeImageId={activeImageId}
        analysisMode={analysisMode}
        setAnalysisMode={setAnalysisMode}
        cogUrlCompare={cogUrlCompare}
        setCogUrlCompare={setCogUrlCompare}
        onRefreshAnnotations={refreshAnnotations}
        aoiBbox={aoiBbox}
        onClearAoi={handleClearAoi}
      />
      <div className="flex-1 relative">
        <MapComponent 
          cogUrl={cogUrl} 
          vizParams={vizParams}
          opacity={opacity}
          onSelectImage={handleSelectImage}
          analysisMode={analysisMode}
          cogUrlCompare={cogUrlCompare}
          onRefreshAnnotations={refreshAnnotations}
          onAoiDrawn={handleAoiDrawn}
          clearAoi={clearAoiTrigger}
          onClearAoiComplete={handleClearAoiComplete}
        />
        {!cogUrl && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full text-white pointer-events-none z-10">
            {t('select_image_hint')}
          </div>
        )}
      </div>
    </div>
  );
}

function AppContent() {
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const shortcuts = useMemo(() => [
    {
      id: 'global-help',
      keys: ['?'],
      action: () => setIsHelpOpen(true),
      description: 'open_help'
    },
    {
      id: 'global-close',
      keys: ['Escape'],
      action: () => setIsHelpOpen(false),
      description: 'close_modal'
    }
  ], []);

  useShortcuts(shortcuts);

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/collections/:id" element={<PublicCollection />} />
      </Routes>
      <KeyboardShortcutsHelp isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
}

function App() {
  return (
    <Router>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <AuthProvider>
          <ShortcutProvider>
            <AppContent />
          </ShortcutProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
