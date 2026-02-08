import { useState, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sidebar } from './components/Sidebar';
import { MapComponent } from './components/MapComponent';
import { AuthProvider } from './context/AuthContext';
import { ShortcutProvider, useShortcuts } from './context/ShortcutContext';
import { KeyboardShortcutsHelp } from './components/KeyboardShortcutsHelp';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { PublicCollection } from './pages/PublicCollection';

function Home() {
  const { t } = useTranslation();
  const [cogUrl, setCogUrl] = useState<string | null>(null);
  const [vizParams, setVizParams] = useState({
    min: 0,
    max: 255, 
    bands: [1, 2, 3] 
  });

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', background: '#000' }}>
      <Sidebar 
        vizParams={vizParams} 
        setVizParams={setVizParams} 
        onSelectImage={setCogUrl} 
      />
      <div style={{ flex: 1, position: 'relative' }}>
        <MapComponent 
          cogUrl={cogUrl} 
          vizParams={vizParams}
          onSelectImage={setCogUrl}
        />
        {!cogUrl && (
          <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', 
            background: 'rgba(0,0,0,0.7)', padding: '10px 20px', borderRadius: '20px', color: '#fff', pointerEvents: 'none', zIndex: 10 }}>
            {t('select_image_hint')}
          </div>
        )}
      </div>
    </div>
  );
}

function AppContent() {
  const { t } = useTranslation();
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
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/collections/:id" element={<PublicCollection />} />
        </Routes>
      </Router>
      <KeyboardShortcutsHelp isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <ShortcutProvider>
        <AppContent />
      </ShortcutProvider>
    </AuthProvider>
  );
}

export default App;
