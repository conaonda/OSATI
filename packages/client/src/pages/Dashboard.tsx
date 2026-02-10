import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, HardDrive, Activity, TrendingUp, AlertTriangle, ShieldCheck, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { DistributionMap } from '../components/DistributionMap';
import { TimeSeriesChart } from '../components/TimeSeriesChart';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';


const COLORS = ['#2A9D8F', '#457B9D', '#E76F51', '#F4A261', '#E9C46A'];

export function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract filters from URL
  const filters = {
    start_date: searchParams.get('start_date'),
    end_date: searchParams.get('end_date'),
    max_cloud_cover: searchParams.get('max_cloud_cover'),
    source: searchParams.get('source')
  };

  const hasFilters = Object.values(filters).some(val => val !== null);

  useEffect(() => {
    const queryParams = new URLSearchParams();
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.max_cloud_cover) queryParams.append('max_cloud_cover', filters.max_cloud_cover);
    if (filters.source) queryParams.append('source', filters.source);

    setLoading(true);
    setError(null);
    fetch(`${API_URL}/stats/summary?${queryParams.toString()}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setStats(data);
      })
      .catch(e => {
        console.error(e);
        setError(e.message || 'Error loading stats');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [searchParams]); // Re-fetch when params change

  if (loading) return <div className="flex items-center justify-center h-screen bg-[#1a1a1a] text-white">{t('loading_dashboard')}</div>;

  if (error) return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#1a1a1a] text-white p-4 text-center">
      <AlertTriangle size={48} className="text-red-500 mb-4" />
      <h2 className="text-xl font-bold mb-2">{t('error')}</h2>
      <p className="text-gray-400 mb-6">{error}</p>
      <button 
        onClick={() => window.location.reload()}
        className="px-6 py-2 bg-blue-600 hover:bg-blue-500 rounded font-bold transition-colors"
      >
        {t('retry')}
      </button>
    </div>
  );

  // Transform data for charts
  // Handle new API response format: bySource is likely { name: string, count: number }[] or object
  const sourceData = Array.isArray(stats?.bySource) 
    ? stats.bySource.map((item: any) => ({
        name: item.name,
        value: item.count
      }))
    : stats?.bySource ? Object.keys(stats.bySource).map(key => ({
        name: key,
        value: stats.bySource[key]
      })) : [];

  const activityData = stats?.recentActivity ? [...stats.recentActivity].reverse().map((item: any) => ({
    date: new Date(item.timestamp).toLocaleDateString(),
    count: item.count
  })) : [];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#1a1a1a] text-gray-900 dark:text-white p-8 transition-colors">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate('/')} className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors">
            <ArrowLeft size={24} className="text-gray-600 dark:text-gray-400" />
          </button>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-teal-500 dark:from-blue-400 dark:to-teal-400 bg-clip-text text-transparent">
              {t('dashboard') || 'Collection Dashboard'}
            </h1>
            <p className="text-gray-500 dark:text-gray-400">{t('dashboard_subtitle')}</p>
          </div>
        </header>

        {hasFilters && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-3">
            <Filter size={20} className="text-blue-600 dark:text-blue-400" />
            <div className="text-sm">
              <span className="font-bold text-blue-800 dark:text-blue-300">Filters Applied:</span>
              <span className="ml-2 text-blue-600 dark:text-blue-400">
                {[
                  filters.start_date && `Start: ${filters.start_date}`,
                  filters.end_date && `End: ${filters.end_date}`,
                  filters.max_cloud_cover && `Max Cloud: ${filters.max_cloud_cover}%`,
                  filters.source && `Source: ${filters.source}`
                ].filter(Boolean).join(' • ')}
              </span>
            </div>
            <button 
              onClick={() => navigate('/dashboard')} 
              className="ml-auto text-xs bg-white dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-black/40 px-3 py-1 rounded border border-blue-200 dark:border-blue-800 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* 1. Stats Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-xs uppercase font-bold tracking-wider">{hasFilters ? 'Filtered Images' : t('total_images')}</h3>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <ImageIcon className="text-blue-500" size={20} />
              </div>
            </div>
            <div className="flex items-end gap-2">
              <div className="text-4xl font-bold text-gray-900 dark:text-white">{stats?.totalImages?.toLocaleString()}</div>
              {hasFilters && stats?.totalDatabaseImages && (
                <div className="text-sm text-gray-500 mb-1">/ {stats.totalDatabaseImages.toLocaleString()} total</div>
              )}
            </div>
            <div className="text-xs text-gray-500 mt-2">{hasFilters ? 'Matching current filters' : t('available_in_library')}</div>
          </div>

          <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-xs uppercase font-bold tracking-wider">{t('collected_today')}</h3>
              <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <Activity className="text-green-500" size={20} />
              </div>
            </div>
            <div className="text-4xl font-bold text-gray-900 dark:text-white">{(stats?.todaysImages || stats?.todayCount || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-500 mt-2">{t('new_assets_ingested')}</div>
          </div>

          <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-xs uppercase font-bold tracking-wider">{t('active_sources')}</h3>
              <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <HardDrive className="text-purple-500" size={20} />
              </div>
            </div>
            <div className="text-4xl font-bold text-gray-900 dark:text-white">{sourceData.length}</div>
            <div className="text-xs text-gray-500 mt-2">{t('satellites_monitored')}</div>
          </div>
        </div>

        {/* 2. Trends & Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Activity Trend (Large) */}
          <div className="lg:col-span-2 bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingUp size={20} className="text-blue-500" />
                {t('recent_activity_30d')}
              </h3>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <XAxis dataKey="date" stroke="#888" fontSize={10} tickFormatter={(val) => val.split('/')[1] + '/' + val.split('/')[0]} axisLine={false} tickLine={false} />
                  <YAxis stroke="#888" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(128,128,128,0.1)' }}
                    contentStyle={{ backgroundColor: '#1a1a1a', border: 'none', borderRadius: '4px' }}
                    labelStyle={{ color: '#aaa' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Source Breakdown (Small) */}
          <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
            <h3 className="text-lg font-bold mb-6">{t('source_distribution')}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {sourceData.map((_entry: { name: string; value: number }, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1a1a1a', border: 'none', borderRadius: '4px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3. New: Time-Series Analysis & Change Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Global NDVI Trend (Simulation) */}
            <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-green-600 dark:text-green-400">
                    <TrendingUp size={20} />
                    Global Vegetation Index (NDVI) Trend
                </h3>
                <TimeSeriesChart 
                    data={[
                        { date: '2024-01-01', value: 0.42 },
                        { date: '2024-01-15', value: 0.45 },
                        { date: '2024-02-01', value: 0.48 },
                        { date: '2024-02-15', value: 0.52 },
                        { date: '2024-03-01', value: 0.58 },
                    ]}
                    label="NDVI Avg"
                />
            </div>

            {/* Change Detection Log */}
            <div className="bg-white dark:bg-[#2a2a2a] p-6 rounded-xl border border-gray-200 dark:border-[#333] shadow-sm">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <ShieldCheck size={20} className="text-teal-500" />
                    Automated Change Reports
                </h3>
                <div className="space-y-4">
                    {[
                        { id: 1, loc: 'Amazon Rainforest', type: 'Deforestation', severity: 'High', date: '2 hours ago' },
                        { id: 2, loc: 'Dubai Coast', type: 'Construction', severity: 'Low', date: '5 hours ago' },
                        { id: 3, loc: 'Ukraine Wheat Fields', type: 'Seasonal Change', severity: 'Medium', date: 'Yesterday' }
                    ].map(report => (
                        <div key={report.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/20 rounded-lg border border-gray-100 dark:border-white/5 group hover:border-blue-500 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${report.severity === 'High' ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                    <AlertTriangle size={16} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold">{report.loc}</div>
                                    <div className="text-[10px] text-gray-500">{report.type} • {report.date}</div>
                                </div>
                            </div>
                            <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                report.severity === 'High' ? 'bg-red-500/20 text-red-400' : 
                                report.severity === 'Medium' ? 'bg-orange-500/20 text-orange-400' : 
                                'bg-blue-500/20 text-blue-400'
                            }`}>
                                {report.severity}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

        {/* 4. Distribution Map */}
        <div className="bg-white dark:bg-[#2a2a2a] rounded-xl border border-gray-200 dark:border-[#333] shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-[#333] flex justify-between items-center bg-gray-50 dark:bg-transparent">
            <h3 className="text-xl font-bold">{t('global_coverage')}</h3>
            <span className="text-sm text-gray-500 dark:text-gray-400">{t('heatmap_visualization')}</span>
          </div>
          <div className="h-[400px] bg-[#111]">
            <DistributionMap />
          </div>
        </div>
      </div>
    </div>
  );
}


