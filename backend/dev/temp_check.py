import sys
sys.path.append('backend')
from services import ai_provider as ap
from google.api_core import exceptions as api_exceptions

class Dummy:
    def generate_content(self, prompt):
        raise api_exceptions.ResourceExhausted('boom')

import types
dummy = Dummy()
ap.genai.GenerativeModel = lambda model: dummy
print(ap.ask_gemini('hello'))
