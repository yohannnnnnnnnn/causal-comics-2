from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

print("\n========== HEALTH CHECK ==========")
response = client.get("/api/health")
print(response.status_code, response.json())
assert response.status_code == 200

print("\n========== AI STATUS ==========")
response = client.get("/api/ai/status")
print(response.status_code, response.json())
assert response.status_code == 200

print("\n========== FALLBACK LESSON ==========")
response = client.post(
    "/api/lesson",
    json={
        "topic": "Projectile Motion",
        "student_level": "beginner",
        "use_ai": False
    }
)
print("Status:", response.status_code)
lesson = response.json()
print("Title:", lesson["title"])
print("Generation mode:", lesson["generation_mode"])
print("AI used:", lesson["ai_used"])
print("Explanation sections:", len(lesson["explanation"]))
print("Quiz questions:", len(lesson["quiz"]))

assert response.status_code == 200
assert lesson["generation_mode"] == "fallback"
assert len(lesson["explanation"]) >= 2
assert len(lesson["quiz"]) >= 1

print("\n========== PROJECTILE PHYSICS ==========")
response = client.post(
    "/api/physics/projectile",
    json={
        "initial_velocity": 20,
        "angle_degrees": 45,
        "gravity": 9.81
    }
)
print("Status:", response.status_code)
physics = response.json()["results"]
print(physics)

assert response.status_code == 200
assert physics["flight_time"] == 2.8832
assert physics["maximum_height"] == 10.1937
assert physics["horizontal_range"] == 40.7747

print("\n========== INVALID INPUT TEST ==========")
response = client.post(
    "/api/physics/projectile",
    json={
        "initial_velocity": 20,
        "angle_degrees": 45,
        "gravity": 0
    }
)
print("Status:", response.status_code)
assert response.status_code == 422

print("\n========== UNSUPPORTED TOPIC TEST ==========")
response = client.post(
    "/api/lesson",
    json={
        "topic": "Quantum Computing",
        "use_ai": False
    }
)
print("Status:", response.status_code)
print(response.json())
assert response.status_code == 422

print("\nALL API TESTS PASSED.")