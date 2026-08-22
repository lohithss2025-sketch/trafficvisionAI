import React, { useState, useEffect } from 'react';
import { getReports, generateReport, getRoads } from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  FileText, FileSpreadsheet, Calendar, Clock, Sparkles, 
  TrendingDown, ShieldCheck, AlertCircle, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';

const Reports = () => {
  const [reportData, setReportData] = useState(null);
  const [roads, setRoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState('Daily');
  
  // Custom Date range selector
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [generating, setGenerating] = useState(false);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await getReports(reportType);
      setReportData(data.data);
      const roadList = await getRoads();
      setRoads(roadList || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to retrieve AI traffic report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [reportType]);

  const handleGenerateCustom = async (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error('Please specify both start and end dates.');
      return;
    }
    setGenerating(true);
    try {
      const res = await generateReport({
        start_date: startDate,
        end_date: endDate,
        report_type: 'custom'
      });
      setReportData(res.data);
      setReportType('Custom');
      toast.success('Custom AI operations report generated!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate custom report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportCSV = () => {
    if (!reportData) return;
    try {
      const csvContent = [];
      csvContent.push(`TrafficVision AI Operations Report - ${reportType}`);
      csvContent.push(`Generated On: ${new Date().toISOString()}`);
      if (reportType === 'Custom') {
        csvContent.push(`Date range: ${reportData.report_period || ''}`);
      }
      csvContent.push("");

      csvContent.push("TRAFFIC METRICS SUMMARY");
      csvContent.push(`Average Network Speed,${reportData.traffic_summary.average_network_speed}`);
      csvContent.push(`Monitored Road Corridors,${reportData.traffic_summary.total_monitored_roads}`);
      csvContent.push(`Peak Congestion Ratio,${reportData.traffic_summary.peak_congestion_rate}`);
      csvContent.push(`Active Incidents,${reportData.traffic_summary.total_incidents_recorded}`);
      csvContent.push("");

      csvContent.push("AI INFERENCE ENGINE");
      csvContent.push(`Model Accuracy,${reportData.prediction_summary.average_accuracy}`);
      csvContent.push(`Inference Models,${reportData.prediction_summary.model_used}`);
      csvContent.push(`False Positive Index,${reportData.prediction_summary.false_positive_rate}`);
      csvContent.push("");

      csvContent.push("ROAD AUDITS PREVIEW");
      csvContent.push("Road Name,Road Type,Latitude,Longitude,Speed Limit");
      roads.forEach(r => {
        csvContent.push([
          `"${r.name}"`,
          r.road_type,
          r.latitude,
          r.longitude,
          r.speed_limit
        ].join(','));
      });

      const csvString = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent.join('\n'));
      const link = document.createElement("a");
      link.setAttribute("href", csvString);
      link.setAttribute("download", `TrafficVisionAI_${reportType}_Report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(`${reportType} CSV dataset exported.`);
    } catch (err) {
      toast.error('Failed to export CSV.');
    }
  };

  const handleExportPDF = () => {
    toast.success('Preparing print layout...');
    window.print();
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 print:p-0">
      <div className="print:hidden">
        <PageHeader 
          title="Operations Reports & AI Diagnostics" 
          subtitle="Generate daily, weekly, or custom range city-wide traffic diagnostics and download CSV datasets."
        />
      </div>

      {/* Print Preview Header */}
      <div className="hidden print:block text-center border-b border-gray-300 pb-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">TrafficVision AI Chennai City Operations Report</h1>
        <p className="text-sm text-gray-500">Log Period: {reportType} | Generated: {new Date().toLocaleString()}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Side: Parameters Panel */}
        <div className="lg:col-span-4 bg-card rounded-2xl border border-border shadow-soft p-6 space-y-5 print:hidden">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text flex items-center space-x-2">
              <Calendar className="text-primary" size={18} />
              <span>Select Template Period</span>
            </h3>
            <div className="space-y-1.5">
              {['Daily', 'Weekly', 'Monthly'].map((type) => (
                <button
                  key={type}
                  onClick={() => setReportType(type)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                    reportType === type 
                      ? 'border-primary bg-primary-50 text-primary-700 shadow-soft' 
                      : 'border-border bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>{type} Log</span>
                  <Clock size={14} className={reportType === type ? 'text-primary' : 'text-gray-400'} />
                </button>
              ))}
            </div>
          </div>

          {/* Custom Date Selector Form */}
          <form onSubmit={handleGenerateCustom} className="pt-4 border-t border-border space-y-3">
            <h3 className="text-sm font-bold text-text flex items-center space-x-2">
              <Calendar className="text-primary" size={18} />
              <span>Generate Custom Range</span>
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-bold block">Start Date</span>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-gray-50 border border-border rounded-lg p-2 outline-none" 
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-bold block">End Date</span>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-gray-50 border border-border rounded-lg p-2 outline-none" 
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={generating}
              className="w-full bg-primary/10 hover:bg-primary/20 text-primary font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
            >
              <RefreshCw size={14} className={generating ? 'animate-spin' : ''} />
              <span>{generating ? 'Compiling Report...' : 'Compile Custom Report'}</span>
            </button>
          </form>

          {/* Exporter Triggers */}
          <div className="pt-4 border-t border-border space-y-2">
            <button
              onClick={handleExportCSV}
              className="w-full bg-primary hover:bg-primary-600 text-white font-semibold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center space-x-2 shadow-soft cursor-pointer"
            >
              <FileSpreadsheet size={16} />
              <span>Export CSV Dataset</span>
            </button>
            <button
              onClick={handleExportPDF}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center space-x-2 border border-border cursor-pointer"
            >
              <FileText size={16} />
              <span>Export PDF / Print Report</span>
            </button>
          </div>
        </div>

        {/* Right Side: Report Preview Panel */}
        {reportData && (
          <div className="lg:col-span-8 bg-card rounded-2xl border border-border shadow-soft p-6 flex flex-col space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-text flex items-center">
                <Sparkles size={16} className="text-primary mr-1.5" />
                <span>AI Automated Operations Report ({reportType})</span>
              </h3>
              <span className="text-[10px] bg-primary-100 text-primary-750 font-extrabold px-2 py-0.5 rounded uppercase">
                {roads.length} Corridors Audited
              </span>
            </div>

            {reportType === 'Custom' && reportData.report_period && (
              <p className="text-xs bg-purple-50 text-purple-850 p-2.5 rounded-xl border border-purple-100 font-semibold">
                Custom period details compiled for: {reportData.report_period}
              </p>
            )}

            {/* Metrics cards grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="bg-gray-50/50 p-4 rounded-xl border border-border">
                <h4 className="text-xs font-bold text-gray-700 mb-2 flex items-center uppercase tracking-wider">
                  <TrendingDown size={14} className="text-primary mr-1.5" /> Traffic Summary
                </h4>
                <ul className="text-xs space-y-1.5 text-gray-650">
                  <li>Average Speed: <strong className="text-text">{reportData.traffic_summary.average_network_speed}</strong></li>
                  <li>Total Roads Monitored: <strong className="text-text">{reportData.traffic_summary.total_monitored_roads}</strong></li>
                  <li>Peak Congestion Rate: <strong className="text-text">{reportData.traffic_summary.peak_congestion_rate}</strong></li>
                  <li>Active Road Incidents: <strong className="text-text">{reportData.traffic_summary.total_incidents_recorded}</strong></li>
                </ul>
              </div>

              <div className="bg-gray-50/50 p-4 rounded-xl border border-border">
                <h4 className="text-xs font-bold text-gray-700 mb-2 flex items-center uppercase tracking-wider">
                  <ShieldCheck size={14} className="text-success mr-1.5" /> Prediction summary
                </h4>
                <ul className="text-xs space-y-1.5 text-gray-650">
                  <li>Model Accuracy: <strong className="text-text">{reportData.prediction_summary.average_accuracy}</strong></li>
                  <li>Model Stack: <strong className="text-text">{reportData.prediction_summary.model_used}</strong></li>
                  <li>False Positive Index: <strong className="text-text">{reportData.prediction_summary.false_positive_rate}</strong></li>
                </ul>
              </div>

              <div className="bg-gray-50/50 p-4 rounded-xl border border-border">
                <h4 className="text-xs font-bold text-gray-700 mb-2 flex items-center uppercase tracking-wider">
                  <AlertCircle size={14} className="text-danger mr-1.5" /> Congestion bottlenecks
                </h4>
                <ul className="text-xs space-y-1.5 text-gray-650">
                  <li>Bottleneck Corridors: <strong className="text-text">{reportData.congestion_analysis.bottlenecks.join(', ')}</strong></li>
                  <li>Average Delay: <strong className="text-text">{reportData.congestion_analysis.average_commute_delay}</strong></li>
                </ul>
              </div>

              <div className="bg-gray-50/50 p-4 rounded-xl border border-border">
                <h4 className="text-xs font-bold text-gray-700 mb-2 flex items-center uppercase tracking-wider">
                  🔥 AI RECOMMENDATIONS LOG
                </h4>
                <ul className="text-xs space-y-1.5 text-gray-650">
                  <li>Reroutes Triggered: <strong className="text-text">{reportData.ai_recommendation_summary.reroute_suggestions_triggered} proposals</strong></li>
                  <li>Compliance rate: <strong className="text-text">{reportData.ai_recommendation_summary.user_compliance_rate}</strong></li>
                  <li>CO2 offset savings: <strong className="text-success font-extrabold">{reportData.ai_recommendation_summary.estimated_co2_saved}</strong></li>
                </ul>
              </div>

            </div>

            <div className="border-t border-border pt-4 text-xs">
              <h4 className="text-xs font-bold text-gray-700 mb-2">Performance High / Lows</h4>
              <p className="text-gray-650">🏆 <strong>Best Performing Road:</strong> {reportData.road_performance.best_performing}</p>
              <p className="text-gray-650 mt-1">🛑 <strong>Worst Performing Bottleneck:</strong> {reportData.road_performance.worst_performing}</p>
            </div>

            {/* Preview of Monitored Roads */}
            <div className="flex-1 overflow-x-auto min-h-[150px] pt-2">
              <span className="text-[10px] font-bold uppercase text-gray-400 block mb-2">Audited Road Preview</span>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-gray-400 font-medium">
                    <th className="py-2 px-3">Road Name</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Speed Limit</th>
                    <th className="py-2 px-3">Midpoint Lat</th>
                    <th className="py-2 px-3">Midpoint Lon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {roads.slice(0, 5).map((road) => (
                    <tr key={road.id} className="hover:bg-gray-50/50">
                      <td className="py-2 px-3 font-bold text-text">{road.name}</td>
                      <td className="py-2 px-3 text-gray-500">{road.road_type}</td>
                      <td className="py-2 px-3 font-semibold">{road.speed_limit} km/h</td>
                      <td className="py-2 px-3 text-gray-600">{road.latitude}</td>
                      <td className="py-2 px-3 text-gray-650">{road.longitude}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default Reports;
