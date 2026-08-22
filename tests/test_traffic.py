import pytest

def test_get_roads(client, operator_headers):
    """Test retrieving list of monitored roads."""
    response = client.get("/api/roads", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "name" in data[0]

def test_get_road_by_id(client, operator_headers):
    """Test retrieving detail for a single road by ID."""
    roads_resp = client.get("/api/roads", headers=operator_headers)
    road_id = roads_resp.json()[0]["id"]

    response = client.get(f"/api/roads/{road_id}", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == road_id
    assert "coordinates" in data

def test_get_road_by_invalid_id(client, operator_headers):
    """Test 404 response for non-existent road ID."""
    response = client.get("/api/roads/99999", headers=operator_headers)
    assert response.status_code == 404

def test_get_traffic_status(client, operator_headers):
    """Test GET /api/traffic status."""
    response = client.get("/api/traffic", headers=operator_headers)
    assert response.status_code == 200

def test_get_live_alerts_and_metadata(client, operator_headers):
    """Test GET /api/traffic/live metadata endpoint."""
    response = client.get("/api/traffic/live", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert "alerts" in data
    assert "signals" in data
    assert "junctions" in data
