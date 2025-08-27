
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { ShopPrice } from '../types';

interface PriceChartProps {
  prices: ShopPrice[];
  userPrice: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-700 p-2 border border-gray-600 rounded-lg shadow-lg">
        <p className="label text-white font-bold">{`${label}`}</p>
        <p className="intro text-amber-300">{`Price: €${payload[0].value.toFixed(2)}`}</p>
      </div>
    );
  }
  return null;
};

const PriceChart: React.FC<PriceChartProps> = ({ prices, userPrice }) => {
  const chartData = [
    ...prices.map(p => ({ name: p.shopName, price: p.price })),
    { name: 'Your Price', price: userPrice }
  ].sort((a, b) => a.price - b.price);

  return (
    <div className="w-full h-64 md:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <XAxis dataKey="name" tick={{ fill: '#d1d5db' }} stroke="#4b5563" angle={-25} textAnchor="end" height={60} interval={0} />
          <YAxis tick={{ fill: '#d1d5db' }} stroke="#4b5563" />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(251, 191, 36, 0.1)' }}/>
          <Bar dataKey="price" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.name === 'Your Price' ? '#F59E0B' : '#6b7280'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceChart;
