import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { MapComponent } from './components/MapComponent';
import { AuthProvider } from './context/AuthContext';
import { Login } from './pages/Login';

function Home() {
  const [cogUrl, setCogUrl] = useState<string | null>(null);
  const [vizParams, setVizParams] = useState({
    min: 0,
    max: 255, // Changed from 3000 to 255 for 8-bit visual assets
    bands: [1, 2, 3] // Changed from [4, 3, 2] to [1, 2, 3] for visual asset (RGB)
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
            Select an image from Sidebar or Zoom in to map
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
