import React, { useState, useEffect } from 'react';
import { getAIRecommendations, getAIPredictions } from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  Sparkles, AlertCircle, Clock, Navigation, 
  ShieldCheck, TrendingUp, Compass, ArrowRight 
} from 'lucide-react';
import toast from 'react-hot-toast';

const AIInsights = () => {
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState([]);
  const [predictions, setPredictions] = useState([]);

  const fetchData = async () => {
    try {
      const [recs, preds] = await Promise.all([
        getAIRecommendations(),
        getAIPredictions()
      ]);
      setRecommendations(recs || []);
      setPredictions(preds || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load AI predictions or routing insights.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader 
        title="AI Traffic Forecasts & Route Recommendations" 
        subtitle="Automated route optimization advice, predictive alerts, and travel departure schedules calibrated by machine learning."
      />

      {loading ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Main Corridor Recommendations */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Predictive Alerts Panel */}
            <div className="bg-gradient-to-br from-purple-900 to-indigo-950 text-white rounded-2xl p-6 shadow-soft space-y-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="text-purple-300 animate-pulse" size={20} />
                <h3 className="text-base font-extrabold tracking-wide uppercase">AI Predictive Alerts</h3>
              </div>
              
              <div className="space-y-3">
                <div className="p-4 bg-white/10 rounded-xl border border-white/15 text-xs flex items-start space-x-3">
                  <AlertCircle size={18} className="text-purple-300 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="bg-purple-500 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider">AI PREDICTION</span>
                    <p className="font-bold mt-1 text-purple-50">TrafficVision AI predicts severe congestion on Anna Salai within 30 minutes.</p>
                    <p className="text-[10px] text-purple-200 mt-0.5">Traffic volume is expected to increase by approximately 24% due to peak evening trends.</p>
                  </div>
                </div>

                <div className="p-4 bg-white/10 rounded-xl border border-white/15 text-xs flex items-start space-x-3">
                  <Clock size={18} className="text-purple-300 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="bg-purple-500 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider">AI PREDICTION</span>
                    <p className="font-bold mt-1 text-purple-50">Heavy congestion expected on OMR during the next 45 minutes.</p>
                    <p className="text-[10px] text-purple-200 mt-0.5">Recommended Action: Use alternate route via East Coast Road (ECR). Expected travel savings: ~12 minutes.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recommendation Cards */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h3 className="text-sm font-bold text-text mb-2 flex items-center space-x-2">
                <Compass className="text-primary" size={18} />
                <span>AI Recommended Alternate Corridors</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="bg-gray-50 border border-border rounded-2xl p-4 flex flex-col justify-between text-xs relative overflow-hidden">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-danger text-[10px] uppercase">AVOID: {rec.avoid_road}</span>
                        <span className="bg-success-100 text-success-850 font-bold px-2 py-0.5 rounded-[5px] text-[10px]">
                          Conf: {Math.round(rec.confidence_score * 100)}%
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-2 py-1 font-semibold text-text">
                        <span>Use</span>
                        <ArrowRight size={14} className="text-gray-400" />
                        <span className="text-primary font-bold">{rec.recommended_route}</span>
                      </div>

                      <p className="text-[10px] text-gray-500">Predicted traffic condition: <span className="font-semibold text-red-500 uppercase">{rec.expected_congestion}</span></p>
                    </div>

                    <div className="border-t border-border pt-3 mt-3 flex justify-between items-center text-[10px] text-gray-500">
                      <div>
                        <span>Est. Departure</span>
                        <p className="font-bold text-text">{rec.recommended_departure_time}</p>
                      </div>
                      <div className="text-right">
                        <span>Saves (~minutes)</span>
                        <p className="font-extrabold text-success text-sm">{Math.round(rec.travel_time)}m</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Multi-Horizon Predictions Table */}
          <div className="lg:col-span-4 bg-card rounded-2xl border border-border p-6 shadow-soft flex flex-col space-y-4">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-text flex items-center">
                <TrendingUp size={16} className="text-primary mr-1.5" />
                <span>Multi-Horizon Speed Forecasts</span>
              </h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Predicted speeds (km/h) for various intervals.</p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto max-h-[580px]">
              {predictions.map((p, idx) => (
                <div key={idx} className="p-3 bg-gray-50 border border-border rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <strong className="text-text font-bold block truncate max-w-[140px]">{p.road_name}</strong>
                    <span className="text-[9px] text-gray-400">Limit: {p.current_speed + 15} km/h</span>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-1 text-center text-[9px] font-semibold text-gray-650 bg-white/70 p-1.5 rounded-lg border border-border/60">
                    <div>
                      <span className="text-[8px] text-gray-400 block">Live</span>
                      <strong className="text-text">{Math.round(p.current_speed)}</strong>
                    </div>
                    <div>
                      <span className="text-[8px] text-gray-400 block">15m</span>
                      <strong className="text-purple-700">{Math.round(p.predicted_speed_15m)}</strong>
                    </div>
                    <div>
                      <span className="text-[8px] text-gray-400 block">30m</span>
                      <strong className="text-purple-700">{Math.round(p.predicted_speed_30m)}</strong>
                    </div>
                    <div>
                      <span className="text-[8px] text-gray-400 block">60m</span>
                      <strong className="text-purple-700">{Math.round(p.predicted_speed_60m)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default AIInsights;
