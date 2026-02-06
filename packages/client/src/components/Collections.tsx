import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { Plus, Trash, FolderOpen } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function Collections() {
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

  if (!token) return <div className="p-4 text-gray-400">Login to view collections</div>;

  return (
    <div className="p-4 text-white">
      <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
        <FolderOpen size={20} /> My Collections
      </h2>
      
      <div className="flex gap-2 mb-4">
        <input 
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New Collection Name"
          className="flex-1 p-2 bg-gray-800 border border-gray-700 rounded text-sm"
        />
        <button 
          onClick={() => newName && createMutation.mutate(newName)}
          disabled={createMutation.isPending}
          className="p-2 bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="text-gray-500 text-sm">Loading...</div>
        ) : collections?.map((col: any) => (
          <div key={col.id} className="flex items-center justify-between p-3 bg-gray-800 rounded border border-gray-700 hover:border-gray-600 group">
            <span className="text-sm">{col.name}</span>
            <button 
              onClick={() => deleteMutation.mutate(col.id)}
              className="text-red-400 opacity-0 group-hover:opacity-100 hover:text-red-300"
            >
              <Trash size={16} />
            </button>
          </div>
        ))}
        {collections?.length === 0 && (
          <div className="text-gray-500 text-sm text-center py-4">No collections yet</div>
        )}
      </div>
    </div>
  );
}
