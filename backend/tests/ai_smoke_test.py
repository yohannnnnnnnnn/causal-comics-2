from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

print("\n========== LIVE OLLAMA LESSON GENERATION ==========")

response = client.post(
    "/api/lesson",
    json={
        "topic": "Projectile Motion",
        "student_level": "beginner",
        "use_ai": True
    }
)

print("HTTP status:", response.status_code)
assert response.status_code == 200

lesson = response.json()

print("Title:", lesson["title"])
print("Generation mode:", lesson["generation_mode"])
print("AI used:", lesson["ai_used"])
print("AI model:", lesson.get("ai_model", "Not used"))
print("Concept:", lesson["concept"])
print("Explanation sections:", len(lesson["explanation"]))

for section in lesson["explanation"]:
    print("\n", section["heading"])
    print(section["body"])

print("\nFallback note:", lesson.get("ai_note", "None"))

assert len(lesson["explanation"]) >= 2
assert len(lesson["quiz"]) >= 1
assert len(lesson["formulas"]) >= 1

print("\n========== LIVE LESSON RESPONSE VALID ==========")