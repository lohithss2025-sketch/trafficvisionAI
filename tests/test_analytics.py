import pytest

def test_get_history_records(client, operator_headers):
    """Test retrieving traffic history records for analytics charts."""
    response = client.get("/api/history", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

def test_get_live_traffic_grid(client, operator_headers):
    """Test retrieving live traffic grid for analytics."""
    response = client.get("/api/live-traffic", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
