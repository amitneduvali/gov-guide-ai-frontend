class VoiceService:
    @staticmethod
    def extract_text(payload):
        if not payload:
            return ""
        for key in ("message", "transcript", "speech_text", "text"):
            value = payload.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
        return ""

    @staticmethod
    def build_voice_metadata(payload, response_text):
        if not payload or not payload.get("synthesize_speech"):
            return {}
        return {
            "speech": {
                "text": response_text,
                "audio_url": None,
                "status": "text_to_speech_not_configured",
            }
        }
