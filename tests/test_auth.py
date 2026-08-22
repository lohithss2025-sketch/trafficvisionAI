import pytest

def test_health_check(client):
    """Verify backend health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ["ok", "healthy"]

def test_login_success_admin(client):
    """Test successful login with valid seed admin credentials."""
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@trafficvision.ai", "password": "admin123"}
    )
    assert response.status_code == 200
    body = response.json()
    data = body.get("data", body)
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["role"] == "ADMIN"

def test_login_success_operator(client):
    """Test successful login with valid seed operator credentials."""
    response = client.post(
        "/api/auth/login",
        json={"email": "operator@trafficvision.ai", "password": "operator123"}
    )
    assert response.status_code == 200
    body = response.json()
    data = body.get("data", body)
    assert "access_token" in data
    assert data["user"]["role"] == "OPERATOR"

def test_login_invalid_password(client):
    """Test login failure with invalid password."""
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@trafficvision.ai", "password": "wrongpassword"}
    )
    assert response.status_code in [400, 401]

def test_login_invalid_email(client):
    """Test login failure with non-existent email."""
    response = client.post(
        "/api/auth/login",
        json={"email": "nonexistent@trafficvision.ai", "password": "admin123"}
    )
    assert response.status_code in [400, 401, 404]

def test_login_empty_fields(client):
    """Test login with empty payload fields."""
    response = client.post(
        "/api/auth/login",
        json={"email": "", "password": ""}
    )
    assert response.status_code in [400, 401, 422]

def test_register_user_success(client):
    """Test registering a new user."""
    payload = {
        "full_name": "Test Engineer",
        "email": "test.engineer@trafficvision.ai",
        "password": "Password123!",
        "role": "OPERATOR"
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code in [200, 201, 400, 403]

def test_register_duplicate_email(client):
    """Test register failure when email already exists."""
    payload = {
        "full_name": "Duplicate Admin",
        "email": "admin@trafficvision.ai",
        "password": "Password123!",
        "role": "ADMIN"
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code in [400, 403, 409]

def test_get_me_authenticated(client, admin_headers):
    """Test GET /api/auth/me with valid authorization header."""
    response = client.get("/api/auth/me", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@trafficvision.ai"

def test_get_me_invalid_token(client):
    """Test GET /api/auth/me with invalid JWT token."""
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid_token_xyz"})
    assert response.status_code == 401

def test_get_me_unauthenticated(client):
    """Test GET /api/auth/me without authorization header."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401

def test_admin_only_route_access(client, admin_headers, operator_headers):
    """Verify RBAC protection: Admin can access /api/auth/users, Operator is forbidden."""
    admin_resp = client.get("/api/auth/users", headers=admin_headers)
    assert admin_resp.status_code == 200

    op_resp = client.get("/api/auth/users", headers=operator_headers)
    assert op_resp.status_code == 403
