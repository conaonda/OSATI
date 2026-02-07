import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Globe, Search } from 'lucide-react';
import { MapComponent } from '../components/MapComponent';
import { ImageThumbnail } from '../components/ImageThumbnail';
import { Image } from '../types/image';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function PublicCollection() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [collection, setCollection] = useState<any>(null);
  const [items, setItems] = useState<Image[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  
  // Viz params for map (read-only default)
  const vizParams = { min: 0, max: 255, bands: [1, 2, 3] };
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/collections/${id}`),
      fetch(`${API_URL}/collections/${id}/items`)
    ])
    .then(async ([colRes, itemsRes]) => {
      if (!colRes.ok) throw new Error(colRes.statusText);
      const colData = await colRes.json();
      const itemsData = await itemsRes.json();
      setCollection(colData);
      setItems(itemsData);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setError('Collection not found or private');
      setLoading(false);
    });
  }, [id]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetch(`${API_URL}/collections/${id}/items?q=${search}`)
      .then(res => res.json())
      .then(data => setItems(data))
      .catch(console.error);
  };

  if (loading) return <div className="h-screen bg-black text-white flex items-center justify-center">Loading...</div>;
  if (error) return <div className="h-screen bg-black text-white flex flex-col items-center justify-center gap-4">
    <div className="text-xl text-red-400">{error}</div>
    <button onClick={() => navigate('/')} className="text-blue-400 hover:underline">Go Home</button>
  </div>;

  return (
    <div className="flex w-screen h-screen bg-black">
      {/* Sidebar - Read Only */}
      <div className="w-80 bg-[#1a1a1a] border-r border-[#333] flex flex-col text-white">
        <div className="p-4 border-b border-[#333]">
          <button onClick={() => navigate('/')} className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white">
            <ArrowLeft size={16} /> Back to OSATI
          </button>
          
          <div className="flex items-center gap-2 mb-2">
            <Globe size={18} className="text-green-400" />
            <h1 className="text-xl font-bold truncate">{collection.name}</h1>
          </div>
          <div className="text-xs text-gray-500">
            Public Collection • {items.length} items
          </div>
        </div>

        <div className="p-4 border-b border-[#333]">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search in collection..."
              className="flex-1 bg-[#222] border border-[#444] rounded px-3 py-1 text-sm text-white"
            />
            <button type="submit" className="bg-blue-600 px-3 rounded text-white">
              <Search size={16} />
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.map(img => (
            <div 
              key={img.id}
              onClick={() => setSelectedImage(img.url)}
              className={`
                group relative flex flex-col bg-[#2a2a2a] rounded-md border overflow-hidden cursor-pointer transition-all
                ${selectedImage === img.url ? 'border-blue-500 ring-1 ring-blue-500' : 'border-[#333] hover:border-[#555]'}
              `}
            >
              <div className="h-32 w-full bg-black relative">
                 <ImageThumbnail 
                    src={img.thumbnail_url} 
                    alt={img.title || 'Image'} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                    <div className="text-xs font-bold truncate">{img.title || 'Untitled'}</div>
                    <div className="text-[10px] text-gray-300">
                      {new Date(img.created_at).toLocaleDateString()}
                    </div>
                  </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Map - Read Only */}
      <div className="flex-1 relative">
        <MapComponent 
          cogUrl={selectedImage} 
          vizParams={vizParams}
          onSelectImage={setSelectedImage}
        />
        {!selectedImage && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/70 px-4 py-2 rounded-full text-white pointer-events-none z-10">
            Select an image to view
          </div>
        )}
      </div>
    </div>
  );
}
