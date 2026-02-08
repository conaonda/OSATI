import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, HardDrive, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { DistributionMap } from '../components/DistributionMap';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const COLORS = ['#2A9D8F', '#457B9D', '#E76F51', '#F4A261', '#E9C46A'];

export function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/stats/summary`)
      .then(res => res.json())
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  if (loading) return <div className="flex items-center justify-center h-screen bg-[#1a1a1a] text-white">{t('loading_dashboard')}</div>;

  // Transform data for charts
  const sourceData = stats?.bySource ? Object.keys(stats.bySource).map(key => ({
    name: key,
    value: stats.bySource[key]
  })) : [];

  const activityData = stats?.recentActivity ? [...stats.recentActivity].reverse().map((item: any) => ({
    date: new Date(item.timestamp).toLocaleDateString(),
    count: item.count
  })) : [];

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate('/')} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-teal-400 bg-clip-text text-transparent">
              {t('dashboard') || 'Collection Dashboard'}
            </h1>
            <p className="text-gray-400">{t('dashboard_subtitle')}</p>
          </div>
        </header>

        {/* 1. Stats Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-[#2a2a2a] p-6 rounded-lg border border-[#333] shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-sm uppercase font-bold">{t('total_images')}</h3>
              <ImageIcon className="text-blue-500" />
            </div>
            <div className="text-4xl font-bold">{stats?.totalImages?.toLocaleString()}</div>
            <div className="text-xs text-gray-500 mt-2">{t('available_in_library')}</div>
          </div>

          <div className="bg-[#2a2a2a] p-6 rounded-lg border border-[#333] shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-sm uppercase font-bold">{t('collected_today')}</h3>
              <Activity className="text-green-500" />
            </div>
            <div className="text-4xl font-bold">{stats?.todayCount?.toLocaleString()}</div>
            <div className="text-xs text-gray-500 mt-2">{t('new_assets_ingested')}</div>
          </div>

          <div className="bg-[#2a2a2a] p-6 rounded-lg border border-[#333] shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-400 text-sm uppercase font-bold">{t('active_sources')}</h3>
              <HardDrive className="text-purple-500" />
            </div>
            <div className="text-4xl font-bold">{sourceData.length}</div>
            <div className="text-xs text-gray-500 mt-2">{t('satellites_monitored')}</div>
          </div>
        </div>

        {/* 2. Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Source Breakdown (Pie) */}
          <div className="bg-[#2a2a2a] p-6 rounded-lg border border-[#333] shadow-lg">
            <h3 className="text-xl font-bold mb-6">{t('source_distribution')}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {sourceData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#333', border: 'none', borderRadius: '4px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Activity Trend (Bar) */}
          <div className="bg-[#2a2a2a] p-6 rounded-lg border border-[#333] shadow-lg">
            <h3 className="text-xl font-bold mb-6">{t('recent_activity_30d')}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <XAxis dataKey="date" stroke="#666" fontSize={10} tickFormatter={(val) => val.split('/')[1] + '/' + val.split('/')[0]} />
                  <YAxis stroke="#666" fontSize={10} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.1)' }}
                    contentStyle={{ backgroundColor: '#333', border: 'none', borderRadius: '4px' }}
                    labelStyle={{ color: '#aaa' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3. Distribution Map */}
        <div className="bg-[#2a2a2a] rounded-lg border border-[#333] shadow-lg overflow-hidden">
          <div className="p-6 border-b border-[#333] flex justify-between items-center">
            <h3 className="text-xl font-bold">{t('global_coverage')}</h3>
            <span className="text-sm text-gray-400">{t('heatmap_visualization')}</span>
          </div>
          <div className="h-[400px] bg-[#111]">
            <DistributionMap />
          </div>
        </div>
      </div>
    </div>
  );
}

