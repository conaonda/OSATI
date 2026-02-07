import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Plus, Trash, FolderOpen, Share2, Globe, Lock } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function Collections() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState('');

  const { data: collections, isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/collections`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.json();
    },
    enabled: !!token
  });

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      await fetch(`${API_URL}/collections`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ name })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      setNewName('');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`${API_URL}/collections/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, is_public }: { id: number; is_public: boolean }) => {
      await fetch(`${API_URL}/collections/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ is_public })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    }
  });

  const handleShare = async (col: any) => {
    const newStatus = !col.is_public;
    updateMutation.mutate({ id: col.id, is_public: newStatus });
    
    if (newStatus) {
      const url = `${window.location.origin}/collections/${col.id}`;
      await navigator.clipboard.writeText(url);
      alert(`${t('collection_public_msg')}\n${url}`);
    } else {
      alert(t('collection_private_msg'));
    }
  };

  if (!token) return <div className="p-4 text-gray-400">{t('login_to_view_collections')}</div>;

  return (
    <div className="p-4 text-white">
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <FolderOpen size={20} /> {t('my_collections')}
      </h2>
      
      <div className="flex gap-2 mb-4">
        <input 
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={t('new_collection_name')}
          className="flex-1 p-2 bg-gray-800 border border-gray-700 rounded text-sm text-white"
        />
        <button 
          onClick={() => newName && createMutation.mutate(newName)}
          disabled={createMutation.isPending}
          className="p-2 bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 text-white"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="text-gray-500 text-sm">{t('loading')}</div>
        ) : collections?.map((col: any) => (
          <div key={col.id} className="flex items-center justify-between p-3 bg-gray-800 rounded border border-gray-700 hover:border-gray-600 group">
            <div className="flex items-center gap-2 overflow-hidden">
              {col.is_public ? <Globe size={14} className="text-green-400 flex-shrink-0" /> : <Lock size={14} className="text-gray-500 flex-shrink-0" />}
              <span className="text-sm truncate">{col.name}</span>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => handleShare(col)}
                className={`p-1 hover:bg-gray-700 rounded ${col.is_public ? 'text-green-400' : 'text-gray-400'}`}
                title={col.is_public ? t('make_private') : t('share_publicly')}
              >
                <Share2 size={16} />
              </button>
              <button 
                onClick={() => deleteMutation.mutate(col.id)}
                className="p-1 hover:bg-gray-700 rounded text-red-400 hover:text-red-300"
                title={t('delete')}
              >
                <Trash size={16} />
              </button>
            </div>
          </div>
        ))}
        {collections?.length === 0 && (
          <div className="text-gray-500 text-sm text-center py-4">{t('no_collections')}</div>
        )}
      </div>
    </div>
  );
}
