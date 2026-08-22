import pytest

def test_get_alerts(client, operator_headers):
    """Test retrieving active alerts and notifications."""
    response = client.get("/api/alerts", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert "alerts" in data
    assert "notifications" in data

def test_get_nearby_alerts(client, operator_headers):
    """Test 5km radius alert filtering."""
    response = client.get(
        "/api/alerts/nearby?lat=13.0600&lon=80.2500&radius_km=5.0",
        headers=operator_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
