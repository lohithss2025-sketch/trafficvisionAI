import pytest

def test_get_general_predictions(client, operator_headers):
    """Test retrieving general AI predictions."""
    response = client.get("/api/predict", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

def test_get_prediction_by_road(client, operator_headers):
    """Test AI prediction output for single road."""
    roads_resp = client.get("/api/roads", headers=operator_headers)
    road_id = roads_resp.json()[0]["id"]

    response = client.get(f"/api/predict-road/{road_id}", headers=operator_headers)
    assert response.status_code == 200
    data = response.json()
    assert "road_name" in data
    assert "predicted_speed" in data or "current_speed" in data
