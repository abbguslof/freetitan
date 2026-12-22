#!/usr/bin/env python3
import re
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DOCS = REPO_ROOT / "docs"


class TestDocsSite(unittest.TestCase):
    def test_required_site_files_exist(self):
        for rel in (
            "mkdocs.yml",
            "requirements-docs.txt",
            ".github/workflows/docs.yml",
            ".github/workflows/ci.yml",
            ".github/FUNDING.yml",
            ".github/ISSUE_TEMPLATE/config.yml",
            ".github/ISSUE_TEMPLATE/bug_report.yml",
            ".github/ISSUE_TEMPLATE/hardware_report.yml",
            ".github/ISSUE_TEMPLATE/feature_request.yml",
            ".github/DISCUSSION_TEMPLATE/q-and-a.yml",
            ".github/DISCUSSION_TEMPLATE/show-and-tell.yml",
            ".github/DISCUSSION_TEMPLATE/ideas.yml",
            ".github/PULL_REQUEST_TEMPLATE.md",
            "assets/banner.svg",
            "assets/social-preview.png",
            "docs/index.md",
            "docs/community.md",
            "docs/project.md",
            "docs/guides/customize.md",
            "docs/guides/custom-ui.md",
            "docs/guides/share.md",
            "examples/custom-ui/index.html",
            "examples/custom-ui/style.css",
            "examples/custom-ui/app.js",
            "daemon/assets/custom-ui.js",
            "tools/deploy_custom_ui.py",
            "docs/guides/smart-home.md",
            "docs/guides/faq.md",
            "docs/guides/testing.md",
            "docs/reference/configuration.md",
            "docs/decisions/index.md",
            "docs/robots.txt",
            "docs/logo/freetitan.svg",
            "docs/stylesheets/extra.css",
        ):
            self.assertTrue((REPO_ROOT / rel).is_file(), rel)

    def test_docs_symlinks_resolve(self):
        for name, target in (("assets", "banner.svg"), ("design", "home.png")):
            path = DOCS / name
            self.assertTrue(path.is_symlink(), name)
            self.assertTrue((path / target).is_file(), f"docs/{name}/{target}")

    def test_mkdocs_nav_targets_exist(self):
        text = (REPO_ROOT / "mkdocs.yml").read_text(encoding="utf-8")
        nav = text.split("nav:", 1)[1]
        targets = re.findall(r":\s+([A-Za-z0-9_./-]+\.md)\s*$", nav, re.MULTILINE)
        self.assertGreater(len(targets), 10)
        for rel in targets:
            self.assertTrue((DOCS / rel).is_file(), f"mkdocs nav target missing: {rel}")

    def test_docs_pages_use_github_links_for_root_files(self):
        for path in DOCS.rglob("*.md"):
            text = path.read_text(encoding="utf-8", errors="replace")
            self.assertNotIn("](../README.md)", text, str(path))
            self.assertNotIn("](../STATE.md)", text, str(path))
            self.assertNotIn("](../CONTRIBUTING.md)", text, str(path))

    def test_readme_points_unrooted_owners_to_toolkit(self):
        readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("Root my TV first (not rooted yet?)", readme)
        self.assertIn("https://github.com/abbguslof/philips-titanos-tools", readme)
        self.assertIn("## Support", readme)
        self.assertIn("https://github.com/sponsors/abbguslof", readme)

    def test_work_in_progress_is_clear(self):
        readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("Experimental work in progress", readme)
        self.assertIn("placeholder", readme)
        self.assertIn("Custom app support", readme)
        index = (DOCS / "index.md").read_text(encoding="utf-8")
        self.assertIn("Work in progress", index)
        state = (REPO_ROOT / "STATE.md").read_text(encoding="utf-8")
        self.assertIn("experimental work in progress", state)
        self.assertIn("placeholder", (REPO_ROOT / "docs" / "guides" / "faq.md").read_text(encoding="utf-8"))

    def test_issue_chooser_links_toolkit_and_advisories(self):
        text = (REPO_ROOT / ".github" / "ISSUE_TEMPLATE" / "config.yml").read_text(encoding="utf-8")
        self.assertIn("philips-titanos-tools/issues/new/choose", text)
        self.assertIn("security/advisories/new", text)

    def test_discussion_templates_are_yaml_forms(self):
        templates = REPO_ROOT / ".github" / "DISCUSSION_TEMPLATE"
        for name in ("q-and-a.yml", "show-and-tell.yml", "ideas.yml"):
            text = (templates / name).read_text(encoding="utf-8")
            self.assertIn("title:", text, name)
            self.assertIn("body:", text, name)
            self.assertIn("checkboxes", text, name)

    def test_docs_workflow_skips_deploy_without_pages(self):
        text = (REPO_ROOT / ".github/workflows/docs.yml").read_text(encoding="utf-8")
        self.assertIn("mkdocs build --strict", text)
        self.assertIn("steps.pages.outputs.enabled", text)
        self.assertIn("needs.build.outputs.pages == 'true'", text)

    def test_issue_forms_are_yaml_forms(self):
        templates = REPO_ROOT / ".github" / "ISSUE_TEMPLATE"
        for name in ("bug_report.yml", "hardware_report.yml", "feature_request.yml"):
            text = (templates / name).read_text(encoding="utf-8")
            self.assertIn("name:", text, name)
            self.assertIn("body:", text, name)
            self.assertIn("checkboxes", text, name)


if __name__ == "__main__":
    unittest.main()
