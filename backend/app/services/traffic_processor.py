import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger(__name__)

def compute_speed_ratio(current_speed: float, free_flow_speed: float) -> float:
    """Computes speed ratio = currentSpeed / freeFlowSpeed bounded between 0.0 and 1.0."""
    if free_flow_speed <= 0:
        return 1.0
    return max(0.0, min(1.0, float(current_speed) / float(free_flow_speed)))

def classify_traffic_severity(speed_ratio: float) -> Dict[str, Any]:
    """
    Traffic Color & Severity Classification Rules:
    - GREEN: 85% to 100% (Normal traffic)
    - YELLOW: 65% to 85% (Moderate traffic)
    - ORANGE: 45% to 65% (Heavy slowdown)
    - RED: 15% to 45% (Severe congestion)
    - DARK RED / MAROON: 0% to 15% (Near standstill)
    """
    if speed_ratio >= 0.85:
        return {
            "severity": "GREEN",
            "label": "Normal Traffic",
            "color": "#16a34a",
            "weight": 4.5,
            "opacity": 0.80
        }
    elif speed_ratio >= 0.65:
        return {
            "severity": "YELLOW",
            "label": "Moderate Traffic",
            "color": "#eab308",
            "weight": 5.0,
            "opacity": 0.80
        }
    elif speed_ratio >= 0.45:
        return {
            "severity": "ORANGE",
            "label": "Heavy Slowdown",
            "color": "#f97316",
            "weight": 5.5,
            "opacity": 0.85
        }
    elif speed_ratio >= 0.15:
        return {
            "severity": "RED",
            "label": "Severe Congestion",
            "color": "#dc2626",
            "weight": 5.5,
            "opacity": 0.85
        }
    else:
        return {
            "severity": "DARK RED",
            "label": "Near Standstill",
            "color": "#7f1d1d",
            "weight": 6.0,
            "opacity": 0.90
        }

def process_traffic_segment(
    road_id: Any,
    road_name: str,
    road_type: str,
    current_speed: float,
    free_flow_speed: float,
    geometry: List[List[float]],
    traffic_delay: float = 0.0
) -> Dict[str, Any]:
    """
    Processes a single road segment into clean, deduplicated traffic segment data for map rendering.
    """
    speed_ratio = compute_speed_ratio(current_speed, free_flow_speed)
    classification = classify_traffic_severity(speed_ratio)

    # Adjust line width based on road hierarchy (normal: 4.5px, major: 5.5px)
    r_type_lower = (road_type or "").lower()
    is_major = r_type_lower in ["highway", "expressway", "major", "ecr", "gst road", "arterial"]
    base_weight = 5.5 if is_major else 4.5

    return {
        "roadId": str(road_id),
        "name": road_name or "Chennai Road",
        "roadType": road_type or "Arterial",
        "currentSpeed": round(float(current_speed), 1),
        "freeFlowSpeed": round(float(free_flow_speed), 1),
        "speedRatio": round(speed_ratio, 2),
        "severity": classification["severity"],
        "label": classification["label"],
        "color": classification["color"],
        "weight": base_weight,
        "opacity": classification["opacity"],
        "geometry": geometry,
        "trafficDelay": round(float(traffic_delay), 1)
    }

def deduplicate_segments(segments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Deduplicates traffic segments by roadId to prevent overlapping redundant line rendering."""
    seen = set()
    deduped = []
    for s in segments:
        rid = s.get("roadId")
        if rid and rid not in seen:
            seen.add(rid)
            deduped.append(s)
    return deduped
