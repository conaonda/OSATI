import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Key, Copy, Trash2, ShieldAlert, Plus, Check, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface ApiKey {
  id: number;
  name: string;
  prefix: string;
  status: 'active' | 'revoked';
  created_at: string;
  last_used_at: string | null;
}

export function DeveloperSettings() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchKeys = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('osati_token');
      const res = await fetch(`${API_URL}/api-keys`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) {
        if (res.status === 401) {
             // Handle unauthorized if needed, but for now just clear keys
             setKeys([]);
             return;
        }
        throw new Error(`Failed to fetch keys: ${res.status}`);
      }

      const data = await res.json();
      if (Array.isArray(data)) {
        setKeys(data);
      } else {
        console.error('Invalid API response:', data);
        setKeys([]);
      }
    } catch (e) {
      console.error(e);
      setKeys([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, [user]);

  const handleCreateKey = async () => {
    if (!newKeyName) return;
    try {
      const token = localStorage.getItem('osati_token');
      const res = await fetch(`${API_URL}/api-keys`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ name: newKeyName })
      });

      if (!res.ok) {
        throw new Error(`Failed to create API key: ${res.status}`);
      }

      const data = await res.json();
      if (data && data.key) {
        setGeneratedKey(data.key);
        setNewKeyName('');
        fetchKeys();
      } else {
        console.error('Invalid response format: missing key', data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteKey = async (id: number) => {
    if (!confirm(t('confirm_delete_key'))) return;
    try {
      const token = localStorage.getItem('osati_token');
      await fetch(`${API_URL}/api-keys/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchKeys();
    } catch (e) {
      console.error(e);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!user) {
    return (
      <div className="p-4 text-center">
        <ShieldAlert size={48} className="mx-auto text-gray-400 mb-4" />
        <p className="text-sm text-gray-500">{t('login_required_for_api')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{t('api_keys')}</h3>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed italic">
          {t('api_key_intro')}
        </p>
      </div>

      {generatedKey ? (
        <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
          <div className="text-[10px] font-bold text-green-700 dark:text-green-400 uppercase mb-2 flex items-center gap-1">
            <Check size={12} /> {t('key_generated_warning')}
          </div>
          <div className="flex gap-2">
            <code className="flex-1 p-2 bg-white dark:bg-black rounded border border-green-200 dark:border-green-800 text-[10px] break-all font-mono">
              {generatedKey}
            </code>
            <button 
              onClick={() => copyToClipboard(generatedKey)}
              className="p-2 bg-green-600 text-white rounded hover:bg-green-500 transition-colors flex-shrink-0"
              title={t('copy')}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <button 
            onClick={() => setGeneratedKey(null)}
            className="mt-3 w-full py-1 text-[10px] font-bold text-green-700 dark:text-green-400 border border-green-300 dark:border-green-800 rounded hover:bg-green-100 dark:hover:bg-green-800/30 transition-colors"
          >
            {t('done')}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input 
            type="text" 
            placeholder={t('api_key_name_placeholder')}
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="flex-1 p-2 bg-gray-100 dark:bg-[#222] border border-gray-200 dark:border-[#333] rounded text-xs text-gray-900 dark:text-white"
          />
          <button 
            onClick={handleCreateKey}
            disabled={!newKeyName}
            className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded transition-colors"
          >
            <Plus size={18} />
          </button>
        </div>
      )}

      <div className="space-y-3">
        {loading && <div className="text-center py-4"><RefreshCw size={24} className="animate-spin mx-auto text-gray-400" /></div>}
        
        {!loading && keys.length === 0 && !generatedKey && (
          <div className="text-center py-8 border-2 border-dashed border-gray-100 dark:border-[#333] rounded-md">
            <Key size={32} className="mx-auto text-gray-300 dark:text-gray-700 mb-2" />
            <p className="text-[10px] text-gray-400">{t('no_api_keys')}</p>
          </div>
        )}

        {keys.map(key => (
          <div key={key.id} className="p-3 bg-gray-50 dark:bg-[#222] rounded border border-gray-200 dark:border-[#333] group hover:border-blue-400 dark:hover:border-blue-900 transition-all">
            <div className="flex justify-between items-start mb-2">
              <div className="min-w-0">
                <div className="text-xs font-bold truncate dark:text-white">{key.name}</div>
                <div className="text-[9px] font-mono text-gray-500 dark:text-gray-400">osati_live_{key.prefix}_****</div>
              </div>
              <button 
                onClick={() => handleDeleteKey(key.id)}
                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                title={t('delete')}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="flex justify-between items-center text-[9px] text-gray-400">
              <span>{new Date(key.created_at).toLocaleDateString()}</span>
              <span>{key.last_used_at ? `${t('last_used')}: ${new Date(key.last_used_at).toLocaleDateString()}` : t('never_used')}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-md">
        <h4 className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase mb-1 flex items-center gap-1">
          <ExternalLink size={10} /> {t('api_docs')}
        </h4>
        <p className="text-[10px] text-blue-600/80 dark:text-blue-400/60 leading-tight">
          {t('api_docs_intro')}
        </p>
        <a 
          href={`${API_URL}/swagger`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="mt-2 inline-block text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
        >
          {t('view_swagger_docs')} →
        </a>
      </div>
    </div>
  );
}

const RefreshCw = ({ size, className }: { size: number, className: string }) => (
  <svg 
    width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
  >
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M3 21v-5h5" />
  </svg>
);
