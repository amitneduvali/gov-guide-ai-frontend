import os
import re
import unittest


class TestAIProviderEnforcement(unittest.TestCase):
    """Fail the build if any production file imports GenAI directly outside services/ai_provider.py"""

    ROOT = os.path.dirname(__file__)
    ALLOWED = os.path.join(ROOT, "services", "ai_provider.py")

    PATTERNS = [
        r"import\s+google\.generativeai",
        r"import\s+google\.genai",
        r"\bgenai\.",
        r"\bGenerativeModel\s*\(",
        r"\.generate_content\s*\(",
        r"\.embed_content\s*\("
    ]

    def test_no_direct_genai_usages_outside_provider(self):
        offenders = []
        for dirpath, dirnames, filenames in os.walk(self.ROOT):
            # skip hidden folders, virtualenvs, and site-packages
            path_parts = [p.lower() for p in dirpath.split(os.sep)]
            if any(part.startswith('.') for part in path_parts):
                continue
            if 'venv' in path_parts or '.venv' in path_parts or 'env' in path_parts or 'site-packages' in dirpath.lower():
                continue
            # skip local dev helpers and scripts directories
            dev_path = os.path.normpath(os.path.join(self.ROOT, 'dev')).lower()
            scripts_path = os.path.normpath(os.path.join(self.ROOT, 'scripts')).lower()
            dirpath_norm = os.path.normpath(dirpath).lower()
            if dirpath_norm.startswith(dev_path) or dirpath_norm.startswith(scripts_path):
                continue
            for fn in filenames:
                if not fn.endswith('.py'):
                    continue
                path = os.path.join(dirpath, fn)
                # allow the provider file itself
                if os.path.abspath(path) == os.path.abspath(self.ALLOWED):
                    continue
                try:
                    with open(path, 'r', encoding='utf-8') as f:
                        for i, line in enumerate(f, start=1):
                            for pat in self.PATTERNS:
                                if re.search(pat, line):
                                    offenders.append(f"{path}:{i}: {line.strip()}")
                except (UnicodeDecodeError, OSError):
                    # skip unreadable files
                    continue

        if offenders:
            self.fail("Direct GenAI usage found outside services/ai_provider.py:\n" + "\n".join(offenders))


if __name__ == '__main__':
    unittest.main()
