import React, { useMemo } from 'react';
import { Polyline, Popup } from 'react-leaflet';

/**
 * Dedicated, high-performance Traffic Flow Layer for React Leaflet.
 * Renders road-aligned traffic flow segments with:
 * - 5-tier speed ratio colors (Green, Yellow, Orange, Red, Dark Red)
 * - Clean road-level stroke widths (4–6px max)
 * - Smooth rounded line caps and joins ('round')
 * - Segment deduplication
 * - Zoom-level hierarchy filtering
 * - NO decorative arrows or fake crossing polylines
 */
const TrafficFlowLayer = ({ segments = [], zoom = 13, onSegmentClick }) => {
  // Deduplicate and filter segments by zoom level hierarchy
  const renderableSegments = useMemo(() => {
    if (!segments || segments.length === 0) return [];
    
    const seenIds = new Set();
    const result = [];

    for (const seg of segments) {
      if (!seg || !seg.roadId || seenIds.has(seg.roadId)) continue;
      if (!seg.geometry || seg.geometry.length < 2) continue;

      // Zoom filtering:
      // LOW ZOOM (< 12): Show major roads only
      // MEDIUM ZOOM (12–14): Major + secondary roads
      // HIGH ZOOM (> 14): All detailed road segments
      const isMajor = (seg.roadType || '').toLowerCase().match(/highway|expressway|major|ecr|gst road|arterial/);
      if (zoom < 12 && !isMajor) {
        continue;
      }

      seenIds.add(seg.roadId);
      result.push(seg);
    }

    return result;
  }, [segments, zoom]);

  return (
    <>
      {renderableSegments.map((seg) => (
        <Polyline
          key={`traffic-seg-${seg.roadId}`}
          positions={seg.geometry}
          pathOptions={{
            color: seg.color || '#16a34a',
            weight: Math.min(6, Math.max(4, seg.weight || 4.5)),
            opacity: seg.opacity || 0.8,
            lineCap: 'round',
            lineJoin: 'round'
          }}
          eventHandlers={{
            click: () => {
              if (onSegmentClick) onSegmentClick(seg);
            }
          }}
        >
          <Popup>
            <div className="p-1.5 text-xs font-sans min-w-[140px]">
              <div className="flex items-center justify-between border-b border-gray-100 pb-1 mb-1">
                <span className="font-bold text-gray-800 truncate">{seg.name}</span>
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: seg.color }}>
                  {seg.severity}
                </span>
              </div>
              <div className="space-y-0.5 text-gray-600 text-[11px]">
                <p>Status: <strong className="text-gray-800">{seg.label}</strong></p>
                <p>Speed: <strong className="text-gray-800">{seg.currentSpeed} km/h</strong> (Limit: {seg.freeFlowSpeed} km/h)</p>
                <p>Speed Ratio: <strong className="text-gray-800">{Math.round((seg.speedRatio || 1) * 100)}%</strong></p>
              </div>
            </div>
          </Popup>
        </Polyline>
      ))}
    </>
  );
};

export default React.memo(TrafficFlowLayer);
