import app.services.ai_service as ai_service


def test_get_llm_client_uses_generic_api_key(monkeypatch):
    monkeypatch.setattr(ai_service.settings, "LLM_API_KEY", "test-key-123")
    monkeypatch.setattr(ai_service.settings, "OPENAI_API_KEY", "")
    monkeypatch.setattr(ai_service.settings, "OPENAI_BASE_URL", "https://example.com/v1")

    client = ai_service.get_llm_client()

    assert client is not None
    assert client.api_key == "test-key-123"
    assert str(client.base_url) == "https://example.com/v1/"


def test_get_llm_api_key_falls_back_to_openai_key(monkeypatch):
    monkeypatch.setattr(ai_service.settings, "LLM_API_KEY", "")
    monkeypatch.setattr(ai_service.settings, "OPENAI_API_KEY", "fallback-openai-key")

    assert ai_service.get_llm_api_key() == "fallback-openai-key"

def test_unrecognized_food_requires_manual_entry(monkeypatch):
    monkeypatch.setattr(ai_service, "client", None)
    assert ai_service.parse_food_log("unrecognized meal") == (None, None, "unavailable")


def test_offline_estimate_labels_its_source(monkeypatch):
    monkeypatch.setattr(ai_service, "client", None)
    assert ai_service.parse_food_log("2 eggs") == (12, 140, "offline")
