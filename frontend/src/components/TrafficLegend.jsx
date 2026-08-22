import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Compact floating Traffic Legend component placed in the bottom-right corner of maps.
 * Displays the 5 traffic flow status levels clearly and unobtrusively.
 */
const TrafficLegend = () => {
  const [collapsed, setCollapsed] = useState(false);

  const tiers = [
    { color: '#16a34a', bg: 'bg-emerald-500', label: 'Normal', range: '85–100%' },
    { color: '#eab308', bg: 'bg-amber-400', label: 'Moderate', range: '65–85%' },
    { color: '#f97316', bg: 'bg-orange-500', label: 'Heavy', range: '45–65%' },
    { color: '#dc2626', bg: 'bg-red-600', label: 'Severe', range: '15–45%' },
    { color: '#7f1d1d', bg: 'bg-red-950', label: 'Standstill', range: '<15%' },
  ];

  return (
    <div className="fixed bottom-6 right-6 z-30 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200/80 p-3 text-xs font-sans pointer-events-auto transition-all animate-fade-in">
      <div 
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-between space-x-3 cursor-pointer select-none"
      >
        <div className="flex items-center space-x-2">
          <Activity size={14} className="text-primary" />
          <span className="font-bold text-gray-800 tracking-wide uppercase text-[10px]">Live Traffic</span>
        </div>
        <button className="text-gray-400 hover:text-gray-600 p-0.5">
          {collapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-2.5 space-y-1.5 pt-2 border-t border-gray-100 min-w-[150px]">
          {tiers.map((t, idx) => (
            <div key={idx} className="flex items-center justify-between text-[11px]">
              <div className="flex items-center space-x-2">
                <span 
                  className="w-3 h-1.5 rounded-full inline-block shrink-0" 
                  style={{ backgroundColor: t.color }}
                />
                <span className="font-medium text-gray-700">{t.label}</span>
              </div>
              <span className="text-[9px] text-gray-400 font-mono ml-2">{t.range}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrafficLegend;
