import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.agents.orchestrator import run_agent


class AgentProviderTests(unittest.TestCase):
    @patch("app.agents.orchestrator.Groq")
    @patch("app.agents.orchestrator.settings.OPENROUTER_API_KEY", "test-openrouter-key")
    @patch("app.agents.orchestrator.settings.OPENROUTER_MODEL", "openrouter/free")
    def test_openrouter_provider_uses_its_endpoint_and_model(self, groq_client):
        message = SimpleNamespace(content="response", tool_calls=None)
        client = groq_client.return_value
        client.chat.completions.create.return_value.choices = [
            SimpleNamespace(message=message)
        ]

        result = run_agent("prompt", skills=[], use_code_mode=False, provider="openrouter")

        self.assertEqual(result, "response")
        groq_client.assert_called_once_with(
            api_key="test-openrouter-key",
            base_url="https://openrouter.ai/api/v1",
        )
        client.chat.completions.create.assert_called_once()
        self.assertEqual(
            client.chat.completions.create.call_args.kwargs["model"],
            "openrouter/free",
        )

    @patch("app.agents.orchestrator.Groq")
    @patch("app.agents.orchestrator.settings.OPENROUTER_API_KEY", "")
    @patch("app.agents.orchestrator.settings.GROQ_API_KEY", "legacy-openrouter-key")
    @patch("app.agents.orchestrator.settings.GROQ_MODEL", "openrouter/free")
    def test_openrouter_supports_existing_groq_env_names(self, groq_client):
        message = SimpleNamespace(content="response", tool_calls=None)
        client = groq_client.return_value
        client.chat.completions.create.return_value.choices = [
            SimpleNamespace(message=message)
        ]

        result = run_agent("prompt", skills=[], use_code_mode=False, provider="openrouter")

        self.assertEqual(result, "response")
        groq_client.assert_called_once_with(
            api_key="legacy-openrouter-key",
            base_url="https://openrouter.ai/api/v1",
        )
        self.assertEqual(
            client.chat.completions.create.call_args.kwargs["model"],
            "openrouter/free",
        )

    @patch("app.agents.orchestrator.settings.OPENROUTER_API_KEY", "")
    @patch("app.agents.orchestrator.settings.GROQ_API_KEY", "")
    def test_missing_openrouter_key_returns_setup_message(self):
        result = run_agent("prompt", skills=[], use_code_mode=False, provider="openrouter")

        self.assertIn("Set OPENROUTER_API_KEY or GROQ_API_KEY", result)


if __name__ == "__main__":
    unittest.main()
