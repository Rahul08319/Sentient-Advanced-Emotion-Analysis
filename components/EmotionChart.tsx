
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { EmotionScore } from '../types';

interface EmotionChartProps {
  data: EmotionScore[];
  colorMap?: Record<string, string>;
}

const EmotionChart: React.FC<EmotionChartProps> = ({ data, colorMap }) => {
  // Determine if we are in dark mode for chart colors
  const isDark = document.documentElement.classList.contains('dark');
  const tickColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <div className="h-[300px] w-full relative">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
          <XAxis type="number" domain={[0, 1]} hide />
          <YAxis 
            dataKey="emotion" 
            type="category" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: tickColor, fontSize: 12, fontWeight: 500 }}
            width={80}
          />
          <Tooltip 
            cursor={{ fill: isDark ? 'rgba(30, 41, 59, 0.4)' : 'rgba(241, 245, 249, 0.5)' }}
            contentStyle={{ 
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              borderRadius: '12px', 
              border: isDark ? '1px solid #1e293b' : 'none', 
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', 
              fontSize: '12px',
              color: isDark ? '#f1f5f9' : '#0f172a'
            }}
            itemStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
            formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Intensity']}
          />
          <Bar 
            dataKey="score" 
            radius={[0, 6, 6, 0]} 
            barSize={24}
            animationDuration={1200}
            animationEasing="ease-in-out"
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={colorMap ? colorMap[entry.emotion] || entry.color : entry.color} 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default EmotionChart;
