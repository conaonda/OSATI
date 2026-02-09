import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface DataPoint {
  date: string;
  value: number;
  cloudCover?: number;
}

interface TimeSeriesChartProps {
  data: DataPoint[];
  title?: string;
  label?: string;
  color?: string;
}

export function TimeSeriesChart({ data, title, label, color = '#10b981' }: TimeSeriesChartProps) {
  const formattedData = data.map(d => ({
    ...d,
    displayDate: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }));

  return (
    <div className="w-full h-48 bg-white dark:bg-[#1a1a1a] rounded-lg border border-gray-100 dark:border-[#333] p-4 shadow-sm">
      {title && (
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-4">
          {title}
        </div>
      )}
      
      <div className="h-full w-full -ml-4">
        <ResponsiveContainer width="100%" height="85%">
          <AreaChart data={formattedData}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.1)" />
            <XAxis 
              dataKey="displayDate" 
              fontSize={9} 
              tick={{ fill: '#888' }} 
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              fontSize={9} 
              tick={{ fill: '#888' }} 
              axisLine={false}
              tickLine={false}
              domain={['auto', 'auto']}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1a1a', 
                border: '1px solid #333', 
                borderRadius: '4px',
                fontSize: '10px'
              }}
              labelStyle={{ color: '#aaa' }}
              itemStyle={{ color: '#fff' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={color} 
              fillOpacity={1} 
              fill="url(#colorValue)" 
              strokeWidth={2}
              name={label || 'Value'}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
