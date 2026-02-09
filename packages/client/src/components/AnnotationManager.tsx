import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Trash2, Edit2, Check, X, Calendar, AlertCircle, BarChart2 } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Annotation {
  id: number;
  geometry: {
      type: string;
      coordinates: any[];
  };
  properties: {
    label?: string;
    color?: string;
  };
  created_at: string;
}

interface AOIStats {
  ndvi_avg: number;
  cloud_cover: number;
  area_sqm: number;
  timestamp: string;
}

interface AnnotationManagerProps {
  onRefreshMap?: () => void;
  activeImageId?: number;
}

export function AnnotationManager({ onRefreshMap, activeImageId }: AnnotationManagerProps) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selectedStats, setSelectedStats] = useState<{ [id: number]: AOIStats | null }>({});
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);

  const { data: annotations, isLoading, isError } = useQuery({
    queryKey: ['annotations'],
    queryFn: async () => {
      if (!token) throw new Error('No token');
      const res = await fetch(`${API_URL}/annotations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch annotations');
      return res.json() as Promise<Annotation[]>;
    },
    enabled: !!token
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_URL}/annotations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete annotation');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['annotations'] });
      setError(null);
      if (onRefreshMap) onRefreshMap();
    },
    onError: (err) => {
      setError(err.message);
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, label }: { id: number; label: string }) => {
      const res = await fetch(`${API_URL}/annotations/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ properties: { label } })
      });
      if (!res.ok) throw new Error('Failed to update annotation');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['annotations'] });
      setEditingId(null);
      setEditLabel('');
      setError(null);
      if (onRefreshMap) onRefreshMap();
    },
    onError: (err) => {
      setError(err.message);
    }
  });

  const handleAnalyze = async (ann: Annotation) => {
    if (!activeImageId) {
        alert(t('select_image_for_analysis') || 'Please select an image on the map first.');
        return;
    }
    
    setAnalyzingId(ann.id);
    try {
        const res = await fetch(`${API_URL}/stats/aoi`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({
                image_id: activeImageId,
                geometry: ann.geometry
            })
        });
        if (!res.ok) throw new Error('Analysis failed');
        const data = await res.json();
        setSelectedStats(prev => ({ ...prev, [ann.id]: data }));
    } catch (err: unknown) {
        if (err instanceof Error) {
            setError(err.message);
        } else {
            setError(String(err));
        }
    } finally {
        setAnalyzingId(null);
    }
  };

  const startEditing = (ann: Annotation) => {
    setEditingId(ann.id);
    setEditLabel(ann.properties?.label || `Annotation #${ann.id}`);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditLabel('');
    setError(null);
  };

  const saveEditing = (id: number) => {
    if (!editLabel.trim()) return;
    updateMutation.mutate({ id, label: editLabel });
  };

  if (!token) return null;

  return (
    <div className="w-full max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-lg shadow-lg overflow-hidden border border-gray-200 dark:border-zinc-800 transition-colors duration-200">
      <div className="p-4 border-b border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950 flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {t('annotations') || 'Annotations'}
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {annotations?.length || 0} {t('items') || 'items'}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm flex items-center gap-2 border-b border-red-100 dark:border-red-900/30">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="divide-y divide-gray-100 dark:divide-zinc-800 max-h-[400px] overflow-y-auto">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 animate-pulse">
            {t('loading') || 'Loading...'}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-red-500 dark:text-red-400">
            {t('error_loading_annotations') || 'Error loading annotations'}
          </div>
        ) : annotations && annotations.length > 0 ? (
          annotations.map((ann) => (
            <div 
              key={ann.id} 
              className="p-3 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors flex items-center justify-between gap-3 group"
            >
              {editingId === ann.id ? (
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-zinc-700 rounded bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-600"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditing(ann.id);
                      if (e.key === 'Escape') cancelEditing();
                    }}
                  />
                  <button
                    onClick={() => saveEditing(ann.id)}
                    disabled={updateMutation.isPending}
                    className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-md transition-colors"
                    title={t('save') || 'Save'}
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={cancelEditing}
                    className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-md transition-colors"
                    title={t('cancel') || 'Cancel'}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100 truncate block">
                        {ann.properties?.label || `Annotation #${ann.id}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      <Calendar size={12} className="opacity-70" />
                      <span>{formatDateTime(ann.created_at)}</span>
                    </div>

                    {/* Stats Result Display */}
                    {selectedStats[ann.id] && (
                        <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/10 rounded border border-blue-100 dark:border-blue-900/20 text-[10px] space-y-1 animate-in zoom-in-95 duration-200">
                            <div className="flex justify-between">
                                <span className="text-gray-500">{t('ndvi_avg')}:</span>
                                <span className="font-bold text-green-600 dark:text-green-400">{selectedStats[ann.id]?.ndvi_avg}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">{t('cloud')}:</span>
                                <span className="font-bold text-blue-600 dark:text-blue-400">{selectedStats[ann.id]?.cloud_cover}%</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">{t('area')}:</span>
                                <span className="font-bold">{(selectedStats[ann.id]!.area_sqm / 1000000).toFixed(2)} km²</span>
                            </div>
                        </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleAnalyze(ann)}
                      disabled={analyzingId === ann.id}
                      className="p-1.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-md transition-colors"
                      title={t('analyze') || 'Analyze'}
                    >
                      <BarChart2 size={16} className={analyzingId === ann.id ? 'animate-pulse' : ''} />
                    </button>
                    <button
                      onClick={() => startEditing(ann)}
                      className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md transition-colors"
                      title={t('rename') || 'Rename'}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(t('confirm_delete') || 'Are you sure you want to delete this annotation?')) {
                          deleteMutation.mutate(ann.id);
                        }
                      }}
                      disabled={deleteMutation.isPending}
                      className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
                      title={t('delete') || 'Delete'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-gray-400 dark:text-zinc-600 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mb-1">
              <Edit2 size={24} className="opacity-50" />
            </div>
            <p>{t('no_annotations') || 'No annotations found'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
