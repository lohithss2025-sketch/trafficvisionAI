import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import TrafficFlowLayer from '../components/TrafficFlowLayer';
import TrafficLegend from '../components/TrafficLegend';
import { getProcessedTrafficSegments } from '../services/trafficService';
import { 
  Activity, Navigation, Layers, TrendingUp, ShieldCheck, AlertTriangle, 
  Clock, ArrowRight, CheckCircle2, MapPin, Sparkles, Cpu, Flame, Zap, 
  BarChart3, Building2, Users, Check, Compass, ChevronRight, Menu, X,
  Radio, Shield, ArrowUpRight, Smartphone, Eye
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [processedSegments, setProcessedSegments] = useState([]);
  const chennaiCenter = [13.0600, 80.2500];

  useEffect(() => {
    const fetchInitialTraffic = async () => {
      try {
        const segs = await getProcessedTrafficSegments({ zoom: 13 });
        setProcessedSegments(segs || []);
      } catch (err) {
        console.error("Failed to load initial landing map traffic:", err);
      }
    };
    fetchInitialTraffic();
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-primary-100 selection:text-primary-800">
      
      {/* 1. STICKY HEADER */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Brand Logo & Name */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-primary-800 flex items-center justify-center text-white shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
              <Activity size={22} className="animate-pulse" />
            </div>
            <div>
              <span className="text-lg font-extrabold text-slate-900 tracking-tight block">TrafficVision AI</span>
              <span className="text-[10px] text-slate-500 font-medium tracking-wide uppercase block -mt-0.5">AI-Powered Urban Traffic Intelligence</span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-8 text-xs font-semibold text-slate-600">
            <button onClick={() => scrollToSection('features')} className="hover:text-primary transition-colors cursor-pointer">Platform</button>
            <button onClick={() => scrollToSection('live-traffic')} className="hover:text-primary transition-colors cursor-pointer flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
              Live Traffic
            </button>
            <button onClick={() => scrollToSection('navigation')} className="hover:text-primary transition-colors cursor-pointer">Navigation</button>
            <button onClick={() => scrollToSection('ai-prediction')} className="hover:text-primary transition-colors cursor-pointer">AI Predictions</button>
            <button onClick={() => scrollToSection('analytics')} className="hover:text-primary transition-colors cursor-pointer">Analytics</button>
            <button onClick={() => scrollToSection('alerts')} className="hover:text-primary transition-colors cursor-pointer">Alerts</button>
            <button onClick={() => scrollToSection('smart-city')} className="hover:text-primary transition-colors cursor-pointer">Smart City</button>
          </nav>

          {/* Authentication Actions */}
          <div className="hidden sm:flex items-center space-x-3">
            {isAuthenticated ? (
              <Link 
                to="/traffic-monitoring"
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-primary hover:bg-primary-600 shadow-md shadow-primary/20 transition-all flex items-center space-x-1.5"
              >
                <span>Go to Control Center</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link 
                  to="/login"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-primary hover:bg-slate-100 transition-all border border-slate-200"
                >
                  Login
                </Link>
                <Link 
                  to="/register"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-primary hover:bg-primary-600 shadow-md shadow-primary/20 transition-all hover:shadow-lg"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger Menu Button */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-6 py-6 space-y-4 shadow-xl animate-fade-in">
            <nav className="flex flex-col space-y-3 text-sm font-semibold text-slate-700">
              <button onClick={() => scrollToSection('features')} className="text-left py-2 hover:text-primary">Platform</button>
              <button onClick={() => scrollToSection('live-traffic')} className="text-left py-2 hover:text-primary flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span> Live Traffic
              </button>
              <button onClick={() => scrollToSection('navigation')} className="text-left py-2 hover:text-primary">Navigation</button>
              <button onClick={() => scrollToSection('ai-prediction')} className="text-left py-2 hover:text-primary">AI Predictions</button>
              <button onClick={() => scrollToSection('analytics')} className="text-left py-2 hover:text-primary">Analytics</button>
              <button onClick={() => scrollToSection('alerts')} className="text-left py-2 hover:text-primary">Alerts</button>
              <button onClick={() => scrollToSection('smart-city')} className="text-left py-2 hover:text-primary">Smart City</button>
            </nav>
            <div className="pt-4 border-t border-slate-100 flex flex-col space-y-2">
              <Link to="/login" className="w-full text-center py-2.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700">
                Login
              </Link>
              <Link to="/register" className="w-full text-center py-2.5 rounded-xl text-xs font-bold bg-primary text-white shadow-md">
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </header>


      {/* 2. HERO SECTION */}
      <section id="hero" className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-50 border border-primary-100 text-primary-800 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
                <span className="uppercase tracking-wider">LIVE CHENNAI TRAFFIC INTELLIGENCE</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.1] tracking-tight">
                See Traffic. <br />
                <span className="bg-gradient-to-r from-primary-600 via-primary-700 to-indigo-700 bg-clip-text text-transparent">
                  Predict Congestion.
                </span> <br />
                Move Smarter.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl mx-auto lg:mx-0">
                TrafficVision AI combines real-time traffic data, historical patterns and machine learning to monitor Chennai traffic, predict congestion and recommend smarter routes.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link 
                  to="/live-map"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-primary hover:bg-primary-600 text-white font-bold text-sm shadow-lg shadow-primary/25 transition-all flex items-center justify-center space-x-2 group cursor-pointer"
                >
                  <span>EXPLORE LIVE TRAFFIC</span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link 
                  to="/navigation"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200 shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Navigation size={16} className="rotate-45 text-primary" />
                  <span>START NAVIGATION</span>
                </Link>
              </div>

              <div className="flex items-center justify-center lg:justify-start space-x-2 text-xs font-semibold text-slate-500 pt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Live traffic monitoring active across Chennai corridors</span>
              </div>
            </div>

            {/* Right Hero Visual: Real Map Component Preview with Floating Overlay Cards */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200/90 shadow-2xl bg-white group">
                
                {/* Map Preview Container */}
                <div className="h-[440px] w-full z-10 relative">
                  <MapContainer 
                    center={chennaiCenter} 
                    zoom={13} 
                    zoomControl={false}
                    dragging={false}
                    scrollWheelZoom={false}
                    className="w-full h-full"
                  >
                    <TileLayer
                      attribution='&copy; OpenStreetMap'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <TrafficFlowLayer segments={processedSegments} zoom={13} />
                  </MapContainer>
                </div>

                {/* Floating Metric Card Top-Left */}
                <div className="absolute top-4 left-4 z-20 bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-slate-200/90 shadow-xl max-w-[200px]">
                  <div className="flex items-center space-x-2 text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">
                    <Activity size={12} className="text-primary" />
                    <span>Live Traffic</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline">
                      <span className="text-[11px] text-slate-500">Average Speed</span>
                      <strong className="text-sm font-extrabold text-slate-900">38 km/h</strong>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-[11px] text-slate-500">Congested Roads</span>
                      <strong className="text-sm font-extrabold text-amber-600">24</strong>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-[11px] text-slate-500">Active Incidents</span>
                      <strong className="text-sm font-extrabold text-red-600">7</strong>
                    </div>
                  </div>
                </div>

                {/* Floating AI Forecast Pill Bottom-Right */}
                <div className="absolute bottom-4 right-4 z-20 bg-slate-900/90 text-white backdrop-blur-md rounded-2xl p-3.5 border border-slate-800 shadow-xl max-w-[240px]">
                  <div className="flex items-center space-x-2 text-purple-400 text-[10px] font-bold uppercase tracking-wider mb-1">
                    <Sparkles size={12} />
                    <span>AI Forecast</span>
                  </div>
                  <p className="text-xs font-bold text-slate-100 leading-snug">
                    High congestion expected on OMR in <span className="text-purple-300 font-extrabold">30 minutes</span>
                  </p>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>


      {/* 3. HERO STATISTICS SECTION */}
      <section className="py-10 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            
            <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-200/60 transition-all hover:bg-slate-100/80">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <Activity size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Live Traffic</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">Real-time Chennai road network monitoring</p>
            </div>

            <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-200/60 transition-all hover:bg-slate-100/80">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
                <Cpu size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">AI Prediction</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">Future congestion forecasting algorithms</p>
            </div>

            <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-200/60 transition-all hover:bg-slate-100/80">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center mb-3">
                <Navigation size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Smart Routing</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">Traffic-aware route recommendations</p>
            </div>

            <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-200/60 transition-all hover:bg-slate-100/80">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                <AlertTriangle size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Alerts</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">Real-time incident & bottleneck notifications</p>
            </div>

          </div>
        </div>
      </section>


      {/* 4. PROBLEM SECTION: WHY TRAFFICVISION AI? */}
      <section id="problem" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
            <span className="text-xs font-extrabold text-primary uppercase tracking-widest bg-primary-50 px-3 py-1 rounded-full border border-primary-100">
              WHY TRAFFICVISION AI?
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Urban Traffic Needs More Than Navigation
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Traditional navigation primarily helps users reach a destination. TrafficVision AI goes further by combining live traffic, historical patterns, machine learning, traffic incidents, route analysis, and AI recommendations to help commuters and traffic authorities understand both current and future traffic conditions.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-6 font-bold text-xl">
                <Flame size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">CONGESTION</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Identify traffic hotspots, road delays, and severe slowdowns across major Chennai arteries before getting stuck.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-6 font-bold text-xl">
                <TrendingUp size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">PREDICTION</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Forecast future traffic conditions 30 to 60 minutes ahead using machine learning trained on historical bottleneck trends.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6 font-bold text-xl">
                <CheckCircle2 size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">ACTION</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Recommend better alternate routes and actionable traffic responses for smooth city mobility and reduced commute times.
              </p>
            </div>

          </div>
        </div>
      </section>


      {/* 5. HOW IT WORKS WORKFLOW */}
      <section id="how-it-works" className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold text-primary uppercase tracking-widest">WORKFLOW</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">How TrafficVision AI Operates</h2>
            <p className="text-xs sm:text-sm text-slate-500">Continuous end-to-end intelligence from road sensors to smart routing.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            
            {[
              { num: '1', step: 'COLLECT', title: 'Live Data Streams', desc: 'Real-time TomTom flow feeds, incident reports, and road sensors.', color: 'border-blue-500 text-blue-600 bg-blue-50' },
              { num: '2', step: 'ANALYZE', title: 'Pattern Recognition', desc: 'Process road speeds, congestion ratios, and bottleneck severity.', color: 'border-indigo-500 text-indigo-600 bg-indigo-50' },
              { num: '3', step: 'PREDICT', title: 'ML Forecasting', desc: 'Predict upcoming congestion 30m+ using trained ML models.', color: 'border-purple-500 text-purple-600 bg-purple-50' },
              { num: '4', step: 'RECOMMEND', title: 'Smart Action', desc: 'Suggest alternate bypass routes and precise departure times.', color: 'border-emerald-500 text-emerald-600 bg-emerald-50' },
            ].map((s, idx) => (
              <div key={idx} className="relative bg-slate-50/70 rounded-2xl p-6 border border-slate-200/80 text-center flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full border-2 ${s.color} flex items-center justify-center font-black text-lg mb-4 shadow-sm`}>
                  {s.num}
                </div>
                <span className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase mb-1">{s.step}</span>
                <h3 className="font-bold text-slate-900 text-sm mb-2">{s.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}

          </div>
        </div>
      </section>


      {/* 6. CORE FEATURES */}
      <section id="features" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold text-primary uppercase tracking-widest">CAPABILITIES</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              One Platform. Complete Traffic Intelligence.
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            
            {[
              { icon: Activity, title: 'LIVE TRAFFIC MONITORING', desc: 'Monitor road speeds, congestion ratios and live traffic flow across Chennai.', link: '/live-map' },
              { icon: Navigation, title: 'SMART NAVIGATION', desc: 'Find routes using travel time, distance and live traffic conditions.', link: '/navigation' },
              { icon: Cpu, title: 'AI TRAFFIC PREDICTION', desc: 'Forecast traffic bottlenecks and congestion before they happen.', link: '/live-map' },
              { icon: AlertTriangle, title: 'TRAFFIC ALERTS', desc: 'Receive accident, road closure and severe congestion alerts.', link: '/live-map' },
              { icon: BarChart3, title: 'TRAFFIC ANALYTICS', desc: 'Understand traffic trends, peak hour patterns and road scores.', link: '/analytics' },
              { icon: Flame, title: 'HEATMAPS', desc: 'Visualize congestion density hotspots across Chennai corridors.', link: '/heatmap' },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={idx} className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                      <Icon size={22} />
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 tracking-wide uppercase mb-2">{f.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-6">{f.desc}</p>
                  </div>
                  <Link 
                    to={f.link} 
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary hover:text-primary-700 transition-colors"
                  >
                    <span>View feature</span>
                    <ChevronRight size={14} />
                  </Link>
                </div>
              );
            })}

          </div>
        </div>
      </section>


      {/* 7. AI PREDICTION FEATURE SECTION */}
      <section id="ai-prediction" className="py-20 bg-slate-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold">
                <Sparkles size={14} />
                <span>PREDICTIVE ML ENGINE</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                TrafficVision AI Doesn't Just See Traffic. <br />
                <span className="text-purple-400">It Predicts What's Next.</span>
              </h2>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                By evaluating historical velocity trends, weather conditions, and live sensor feeds, our machine learning models forecast slowdowns up to 60 minutes in advance.
              </p>

              {/* Prediction Timeline */}
              <div className="space-y-4 pt-2">
                
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="font-extrabold text-emerald-400 w-16">NOW</span>
                    <span className="text-slate-300">Moderate traffic (38 km/h)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">SMOOTH</span>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="font-extrabold text-amber-400 w-16">+30 MIN</span>
                    <span className="text-slate-300">Heavy congestion predicted (22 km/h)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]">HEAVY</span>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
                  <div className="flex items-center space-x-3">
                    <span className="font-extrabold text-red-400 w-16">+60 MIN</span>
                    <span className="text-slate-300">Severe congestion expected (14 km/h)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-[10px]">SEVERE</span>
                </div>

              </div>
            </div>

            {/* AI Recommendation Box */}
            <div className="lg:col-span-6">
              <div className="bg-gradient-to-br from-slate-800 to-slate-850 p-8 rounded-3xl border border-purple-500/30 shadow-2xl space-y-6">
                
                <div className="flex justify-between items-start border-b border-slate-700 pb-4">
                  <div className="flex items-center space-x-2 text-purple-400 font-bold text-xs">
                    <Cpu size={18} />
                    <span className="uppercase tracking-widest">AI ROUTE RECOMMENDATION</span>
                  </div>
                  <span className="text-[10px] font-mono text-purple-300 bg-purple-900/50 border border-purple-700 px-2 py-1 rounded">Confidence: 94%</span>
                </div>

                <div className="space-y-3">
                  <h4 className="text-lg font-bold text-white leading-snug">
                    "Consider an alternate route through ECR."
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    OMR IT corridor is projected to experience a +22 minute delay due to evening peak hour buildup. Switching to ECR bypass bypasses prime congestion bottlenecks.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-700">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Est. Time Saved</span>
                    <strong className="text-2xl font-black text-emerald-400 mt-1 block">12 min</strong>
                  </div>
                  <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-700">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Recommended Departure</span>
                    <strong className="text-2xl font-black text-purple-300 mt-1 block">Now</strong>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>


      {/* 8. LIVE TRAFFIC SECTION (CHENNAI FOCUS) */}
      <section id="live-traffic" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-primary uppercase tracking-widest">LIVE TRAFFIC</span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">LIVE TRAFFIC — CHENNAI</h2>
              <p className="text-xs text-slate-500 mt-1">Traffic conditions update automatically every 30 seconds.</p>
            </div>

            <Link 
              to="/live-map" 
              className="inline-flex items-center space-x-2 text-xs font-bold text-primary hover:underline"
            >
              <span>Open Full Interactive Map</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="relative h-[480px] rounded-3xl overflow-hidden border border-slate-200 shadow-xl">
            <MapContainer 
              center={chennaiCenter} 
              zoom={12} 
              className="w-full h-full z-10"
            >
              <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <TrafficFlowLayer segments={processedSegments} zoom={12} />
            </MapContainer>

            <TrafficLegend />
          </div>

        </div>
      </section>


      {/* 9. SMART NAVIGATION SECTION */}
      <section id="navigation" className="py-20 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold text-primary uppercase tracking-widest">ROUTING</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Traffic-Aware Smart Navigation
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              TrafficVision AI compares route distance, travel time, live congestion and predicted traffic to help select a better route.
            </p>
          </div>

          {/* Navigation Demo UI */}
          <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-lg space-y-6">
            
            <div className="grid sm:grid-cols-2 gap-4 pb-6 border-b border-slate-100">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center space-x-3 text-xs">
                <MapPin size={16} className="text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">FROM</span>
                  <span className="font-bold text-slate-800">Current Location (Chennai Central)</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center space-x-3 text-xs">
                <MapPin size={16} className="text-red-600 flex-shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">TO</span>
                  <span className="font-bold text-slate-800">Chennai International Airport</span>
                </div>
              </div>
            </div>

            {/* 3 Route Cards */}
            <div className="grid sm:grid-cols-3 gap-4">
              
              <div className="p-4 rounded-2xl border-2 border-primary bg-primary-50/20 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-primary uppercase text-[10px] bg-primary-100 px-2 py-0.5 rounded">FASTEST</span>
                  <span className="text-emerald-600 font-bold text-[10px]">No delays</span>
                </div>
                <strong className="text-lg font-black text-slate-900 block">28 min</strong>
                <span className="text-xs text-slate-500 block">14.2 km via GST Road</span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-600 uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded">SHORTEST</span>
                  <span className="text-amber-600 font-bold text-[10px]">+4 min delay</span>
                </div>
                <strong className="text-lg font-black text-slate-900 block">32 min</strong>
                <span className="text-xs text-slate-500 block">13.1 km via Inner Ring Road</span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-600 uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded">LEAST TRAFFIC</span>
                  <span className="text-emerald-600 font-bold text-[10px]">Smooth flow</span>
                </div>
                <strong className="text-lg font-black text-slate-900 block">30 min</strong>
                <span className="text-xs text-slate-500 block">15.5 km via Mount Road Bypass</span>
              </div>

            </div>

            <div className="pt-2 text-center">
              <Link 
                to="/navigation"
                className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-600 text-white font-bold text-xs shadow-md shadow-primary/20 transition-all cursor-pointer"
              >
                <Navigation size={14} className="rotate-45" />
                <span>TRY NAVIGATION</span>
              </Link>
            </div>

          </div>
        </div>
      </section>


      {/* 10. ALERT SYSTEM SECTION */}
      <section id="alerts" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold text-primary uppercase tracking-widest">NOTIFICATIONS</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Real-Time Traffic Alert System</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Stay informed of incidents, accidents, road closures, and predicted congestion bottlenecks.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            
            <div className="bg-red-50/50 border border-red-200/80 rounded-2xl p-6 space-y-4">
              <div className="flex items-center space-x-2 text-red-600 font-extrabold text-xs">
                <AlertTriangle size={18} />
                <span>TRAFFIC ALERT</span>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Accident detected on Mount Road</h4>
                <p className="text-xs text-slate-600 mt-1">2.4 km ahead • Route delay: <span className="font-bold text-red-600">+12 min</span></p>
              </div>
              <div className="bg-white p-3 rounded-xl border border-red-100 text-xs text-slate-700 flex justify-between items-center">
                <span>Alternative route available</span>
                <span className="text-primary font-bold">Reroute &rarr;</span>
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-200/80 rounded-2xl p-6 space-y-4">
              <div className="flex items-center space-x-2 text-amber-600 font-extrabold text-xs">
                <Clock size={18} />
                <span>CONGESTION ALERT</span>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Heavy traffic expected on OMR</h4>
                <p className="text-xs text-slate-600 mt-1">AI prediction: <span className="font-bold text-amber-600">30 minutes ahead</span></p>
              </div>
              <div className="bg-white p-3 rounded-xl border border-amber-100 text-xs text-slate-700 flex justify-between items-center">
                <span>Best departure time</span>
                <span className="text-emerald-600 font-bold">Depart in 10 mins</span>
              </div>
            </div>

          </div>

          <div className="max-w-2xl mx-auto text-center text-xs text-slate-500 leading-relaxed">
            Active navigation users receive route-specific alerts. Users viewing the map receive important nearby alerts within 5 km. Traffic operators can monitor city-wide incidents.
          </div>

        </div>
      </section>


      {/* 11. ANALYTICS PREVIEW SECTION */}
      <section id="analytics" className="py-20 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-primary uppercase tracking-widest">DASHBOARD</span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Traffic Analytics & Insights</h2>
              <p className="text-xs text-slate-500 mt-1">Analyze speed trends, peak hour performance and hotspot density across Chennai.</p>
            </div>

            <Link 
              to="/analytics" 
              className="inline-flex items-center space-x-2 text-xs font-bold text-primary hover:underline"
            >
              <span>View Full Analytics Dashboard</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase">Average Speed Trend</span>
                <span className="text-xs font-bold text-emerald-600">+8% vs yesterday</span>
              </div>
              <strong className="text-3xl font-black text-slate-900 block">38.5 km/h</strong>
              <div className="h-16 flex items-end justify-between space-x-1.5 pt-2">
                {[45, 52, 38, 28, 42, 55, 60].map((v, i) => (
                  <div key={i} className="flex-1 bg-primary/20 rounded-t hover:bg-primary transition-colors" style={{ height: `${v}%` }} />
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase">Congestion Index</span>
                <span className="text-xs font-bold text-amber-600">Moderate</span>
              </div>
              <strong className="text-3xl font-black text-slate-900 block">24%</strong>
              <div className="h-16 flex items-end justify-between space-x-1.5 pt-2">
                {[30, 45, 75, 85, 50, 40, 25].map((v, i) => (
                  <div key={i} className="flex-1 bg-amber-500/30 rounded-t hover:bg-amber-500 transition-colors" style={{ height: `${v}%` }} />
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase">Peak Hours</span>
                <span className="text-xs font-bold text-slate-500">Morning & Evening</span>
              </div>
              <strong className="text-xl font-black text-slate-900 block">08:00 – 10:30 | 17:00 – 20:00</strong>
              <p className="text-xs text-slate-500 leading-relaxed pt-2">Highest volume observed on Anna Salai and OMR corridors.</p>
            </div>

          </div>
        </div>
      </section>


      {/* 12. SMART CITY & USER ROLES SECTION */}
      <section id="smart-city" className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold text-primary uppercase tracking-widest">URBAN MOBILITY</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Built for Smarter Cities</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Empowering traffic authorities, operators, city planners, and daily commuters with unified traffic intelligence.
            </p>
          </div>

          {/* 3 User Role Cards */}
          <div className="grid md:grid-cols-3 gap-8">
            
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-primary flex items-center justify-center font-bold">
                <Building2 size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase">TRAFFIC AUTHORITIES</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> City-wide traffic monitoring</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Incident management</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Long-term traffic analytics & reports</li>
              </ul>
            </div>

            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold">
                <ShieldCheck size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase">TRAFFIC OPERATORS</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Live traffic monitoring</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Active incident broadcast alerts</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Road performance tracking</li>
              </ul>
            </div>

            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                <Users size={20} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 uppercase">COMMUTERS</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Traffic-aware smart navigation</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> Live nearby traffic alerts</li>
                <li className="flex items-center"><Check size={14} className="text-emerald-500 mr-2 flex-shrink-0" /> AI route bypass recommendations</li>
              </ul>
            </div>

          </div>
        </div>
      </section>


      {/* 13. COMPACT TECHNOLOGY BADGES */}
      <section className="py-12 bg-slate-900 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">POWERED BY MODERN TECHNOLOGY</span>
          
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
            {['React', 'FastAPI', 'PostgreSQL', 'Python', 'Scikit-learn', 'XGBoost', 'TensorFlow', 'OpenStreetMap', 'TomTom APIs', 'Docker'].map((tech, idx) => (
              <span key={idx} className="px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200 shadow-sm">
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>


      {/* 14. FINAL CTA SECTION */}
      <section className="py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
            Ready to Make Every Journey Smarter?
          </h2>
          <p className="text-sm sm:text-base text-white/90 max-w-xl mx-auto font-medium">
            Monitor traffic in real time, predict upcoming congestion, and find optimal routes across Chennai.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link 
              to="/live-map"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-xl transition-all"
            >
              OPEN TRAFFICVISION AI
            </Link>
            <Link 
              to="/navigation"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-primary-800/60 hover:bg-primary-800 text-white font-bold text-xs border border-white/20 transition-all"
            >
              START NAVIGATION
            </Link>
          </div>
        </div>
      </section>


      {/* 15. PROFESSIONAL FOOTER */}
      <footer className="bg-slate-950 text-slate-400 py-16 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          
          <div className="col-span-2 space-y-3">
            <div className="flex items-center space-x-2 text-white font-extrabold text-base">
              <Activity size={20} className="text-primary" />
              <span>TrafficVision AI</span>
            </div>
            <p className="text-slate-400 max-w-xs leading-relaxed">
              AI-powered traffic prediction, live road monitoring and congestion management platform for Chennai, Tamil Nadu.
            </p>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-white uppercase text-[10px] tracking-wider block">Platform</span>
            <ul className="space-y-1.5">
              <li><Link to="/live-map" className="hover:text-white">Live Traffic Map</Link></li>
              <li><Link to="/navigation" className="hover:text-white">Smart Navigation</Link></li>
              <li><Link to="/analytics" className="hover:text-white">Analytics Console</Link></li>
              <li><Link to="/heatmap" className="hover:text-white">Heatmaps</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-white uppercase text-[10px] tracking-wider block">Account</span>
            <ul className="space-y-1.5">
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              <li><Link to="/profile" className="hover:text-white">User Profile</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-white uppercase text-[10px] tracking-wider block">Legal</span>
            <ul className="space-y-1.5">
              <li><span className="hover:text-white cursor-pointer">Privacy Policy</span></li>
              <li><span className="hover:text-white cursor-pointer">Terms of Service</span></li>
              <li><span className="hover:text-white cursor-pointer">Documentation</span></li>
            </ul>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-850 pt-8 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-500">
          <span>&copy; 2026 TrafficVision AI. All rights reserved.</span>
          <span className="mt-2 sm:mt-0">Built for Smart City Traffic Operations in Chennai, India.</span>
        </div>
      </footer>

    </div>
  );
};

export default Landing;
