import pytest

def test_calculate_route_mock(client, operator_headers):
    """Test route calculation API endpoint."""
    payload = {
        "from_coords": {"latitude": 13.0600, "longitude": 80.2500},
        "to_coords": {"latitude": 12.9800, "longitude": 80.1800}
    }
    response = client.post("/api/navigation/route", json=payload, headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert "routes" in data or "best_route" in data

def test_start_and_stop_navigation_session(client, operator_headers):
    """Test starting and stopping a live navigation session."""
    start_payload = {
        "source_name": "Anna Salai",
        "source_lat": 13.0600,
        "source_lon": 80.2500,
        "dest_name": "GST Road",
        "dest_lat": 12.9800,
        "dest_lon": 80.1800,
        "route_details": {"summary": "Direct Highway Route"}
    }
    start_resp = client.post("/api/navigation/start", json=start_payload, headers=operator_headers)
    assert start_resp.status_code == 200
    session_data = start_resp.json()
    assert "id" in session_data

    session_id = session_data["id"]
    stop_resp = client.post("/api/navigation/stop", json={"session_id": session_id, "status": "completed"}, headers=operator_headers)
    assert stop_resp.status_code == 200
    assert stop_resp.json()["status"] == "success"
