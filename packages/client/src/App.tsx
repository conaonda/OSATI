import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { MapComponent } from './components/MapComponent';

function App() {
  const [cogUrl, setCogUrl] = useState<string | null>(null);
  const [vizParams, setVizParams] = useState({
    min: 0,
    max: 3000,
    bands: [4, 3, 2]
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
        />
        {!cogUrl && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#666' }}>
            Select an image from the library to start
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
