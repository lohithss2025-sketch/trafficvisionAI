import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Circle, Popup } from 'react-leaflet';
import { getHeatmapLive, getHeatmapHistorical, getHeatmapPredicted } from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import TrafficLegend from '../components/TrafficLegend';
import { Flame, Layers, Info, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const TrafficHeatmap = () => {
  const [loading, setLoading] = useState(true);
  const [heatmapType, setHeatmapType] = useState('live'); // live, historical, predicted
  const [heatmapPoints, setHeatmapPoints] = useState([]);
  const defaultCenter = [13.0600, 80.2500]; // Chennai

  const fetchHeatmap = async () => {
    try {
      let data = [];
      if (heatmapType === 'live') {
        data = await getHeatmapLive();
      } else if (heatmapType === 'historical') {
        data = await getHeatmapHistorical();
      } else if (heatmapType === 'predicted') {
        data = await getHeatmapPredicted();
      }
      setHeatmapPoints(data || []);
    } catch (err) {
      console.error(err);
      toast.error(`Failed to load ${heatmapType} heatmap data.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchHeatmap();
  }, [heatmapType]);

  const getHeatmapColor = (weight) => {
    if (weight > 0.85) return '#7f1d1d'; // Dark Red / Maroon (<15% ratio / severe density)
    if (weight > 0.65) return '#dc2626'; // Red (15%-45%)
    if (weight > 0.45) return '#f97316'; // Orange (45%-65%)
    if (weight > 0.25) return '#eab308'; // Yellow (65%-85%)
    return '#16a34a'; // Green (85%-100%)
  };

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-120px)] min-h-[600px]">
      <PageHeader 
        title="Chennai Traffic Heatmap" 
        subtitle="Analyze vehicle density, congestion bottlenecks, and traffic intensity layers across Chennai."
        actions={
          <button 
            onClick={() => { setLoading(true); fetchHeatmap(); toast.success('Heatmap reloaded'); }}
            className="flex items-center space-x-2 bg-white hover:bg-gray-50 border border-border text-xs font-semibold px-3.5 py-2 rounded-xl text-gray-700 transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw size={14} className="text-primary" />
            <span>Reload Layer</span>
          </button>
        }
      />

      <div className="relative flex-1 rounded-2xl overflow-hidden border border-border shadow-soft bg-white flex">
        {/* Layer selection overlay */}
        <div className="absolute top-4 right-4 z-[1000] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-border p-4 flex flex-col space-y-3 w-64 pointer-events-auto">
          <div className="flex items-center space-x-2 text-xs font-bold text-gray-750 border-b border-border pb-2">
            <Layers size={14} className="text-primary" />
            <span>Heatmap Settings</span>
          </div>

          <div className="space-y-2">
            {[
              { id: 'live', label: 'Live Traffic Flow', desc: 'Real-time TomTom speed ratios' },
              { id: 'historical', label: 'Historical Density', desc: 'Calculated average bottlenecks' },
              { id: 'predicted', label: 'AI Congestion Forecast', desc: 'Predicted flow levels (30m+)' }
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => setHeatmapType(type.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-all flex flex-col cursor-pointer ${
                  heatmapType === type.id 
                    ? 'border-primary bg-primary/5 text-primary-900 font-semibold shadow-soft' 
                    : 'border-border bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-1.5">
                  <Flame size={12} className={heatmapType === type.id ? 'text-primary' : 'text-gray-400'} />
                  <span>{type.label}</span>
                </div>
                <span className="text-[9px] text-gray-450 mt-0.5 ml-3.5">{type.desc}</span>
              </button>
            ))}
          </div>

          {/* Color Legend */}
          <div className="border-t border-border pt-3 mt-1 space-y-2">
            <span className="text-[10px] font-bold uppercase text-gray-400 block">Density Index</span>
            <div className="space-y-1.5 text-[10px] font-medium text-gray-600">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded bg-[#7f1d1d]" />
                <span>Standstill / Severe Jam</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded bg-[#ef4444]" />
                <span>Heavy Congestion</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded bg-[#f97316]" />
                <span>Moderate Slowdown</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded bg-[#22c55e]" />
                <span>Free Flowing Roads</span>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center bg-gray-50/50">
            <Loader />
          </div>
        ) : (
          <MapContainer 
            center={defaultCenter} 
            zoom={12} 
            className="w-full h-full z-10"
            zoomControl={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {heatmapPoints.map((pt, idx) => (
              <Circle
                key={idx}
                center={[pt.lat, pt.lng]}
                radius={400}
                pathOptions={{
                  color: 'transparent',
                  fillColor: getHeatmapColor(pt.weight),
                  fillOpacity: pt.weight * 0.75
                }}
              >
                <Popup>
                  <div className="p-1 space-y-1">
                    <p className="font-bold text-xs text-text">{pt.road_name}</p>
                    <p className="text-[10px] text-gray-500">Speed: {pt.speed} km/h</p>
                    <p className="text-[10px] text-gray-500 font-bold capitalize" style={{ color: getHeatmapColor(pt.weight) }}>
                      Density: {pt.weight > 0.8 ? 'standstill' : pt.weight > 0.6 ? 'critical' : pt.weight > 0.4 ? 'slowdown' : 'normal'}
                    </p>
                  </div>
                </Popup>
              </Circle>
            ))}
          </MapContainer>
        )}
      </div>

      <TrafficLegend />
    </div>
  );
};

export default TrafficHeatmap;
