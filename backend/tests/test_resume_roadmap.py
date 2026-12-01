import json
import unittest
from unittest.mock import patch

import httpx

from app.api.routes.resume import parse_and_tailor


class FakeRoadmapResponse:
    def __init__(self, url):
        self.url = httpx.URL(url)
        self.text = "<html><body>Roadmap content: API design, databases.</body></html>"

    def raise_for_status(self):
        return None


class FakeHttpClient:
    def __init__(self, *args, **kwargs):
        pass

    def get(self, url):
        return FakeRoadmapResponse(url)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        return None


def _agent_response():
    return json.dumps({
        "summary_original": "Software developer",
        "summary_tailored": "Software developer with API experience",
        "matched_skills": ["APIs"],
        "added_skills": [],
        "skill_gaps": ["Authentication"],
        "bullet_improvements": [],
        "suggestions": [],
        "full_tailored_text": "Software developer resume",
    })


class ResumeRoadmapContextTests(unittest.TestCase):
    @patch("app.api.routes.resume.httpx.Client", FakeHttpClient)
    @patch("app.api.routes.resume.run_agent", return_value=_agent_response())
    @patch("app.api.routes.resume.web_search")
    def test_role_search_uses_only_roadmap_sh_references(self, web_search, run_agent):
        roadmap_source = {
            "title": "Backend Developer Roadmap",
            "url": "https://roadmap.sh/backend",
            "snippet": "Learn APIs and authentication.",
        }
        web_search.return_value = [
            roadmap_source,
            {
                "title": "Impersonating result",
                "url": "https://roadmap.sh.attacker.example/backend",
                "snippet": "Not a Roadmap.sh result.",
            },
            {
                "title": "Other source",
                "url": "https://example.com/backend",
                "snippet": "Not the requested reference.",
            },
        ]

        result = parse_and_tailor(
            aimed_role="Backend Engineer",
            target_company="",
            resume_text="Built REST APIs for a student project.",
        )

        search_query = web_search.call_args.args[0]
        self.assertIn("site:roadmap.sh", search_query)
        self.assertIn("Backend Engineer", search_query)
        self.assertEqual(
            result["roadmap_sources"],
            [{
                "title": "Backend Developer Roadmap",
                "url": "https://roadmap.sh/backend",
                "snippet": "Roadmap content: API design, databases.",
            }],
        )

        prompt = run_agent.call_args.kwargs["prompt"]
        self.assertIn("https://roadmap.sh/backend", prompt)
        self.assertIn("Roadmap content: API design, databases.", prompt)
        self.assertNotIn("attacker.example", prompt)
        self.assertNotIn("example.com/backend", prompt)
        self.assertEqual(run_agent.call_args.kwargs["skills"], ["resume_tailor"])
        self.assertFalse(run_agent.call_args.kwargs["use_code_mode"])
        self.assertEqual(run_agent.call_args.kwargs["provider"], "openrouter")

    @patch("app.api.routes.resume.run_agent", return_value=_agent_response())
    @patch("app.api.routes.resume.web_search", return_value=[{"error": "search unavailable"}])
    def test_missing_roadmap_results_are_not_fabricated(self, web_search, run_agent):
        result = parse_and_tailor(
            aimed_role="Unlisted Role",
            target_company="",
            resume_text="A resume with no role requirements.",
        )

        self.assertEqual(result["roadmap_sources"], [])
        self.assertIn("no roadmap.sh references were found", run_agent.call_args.kwargs["prompt"])


if __name__ == "__main__":
    unittest.main()
