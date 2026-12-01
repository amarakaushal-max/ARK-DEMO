from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "qwen/qwen3.8-27b"
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "openrouter/free"
    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_VOICE_ID: str = "21m00Tcm4TlvDq8ikWAM"
    ELEVENLABS_MODEL_ID: str = "eleven_flash_v2_5"
    ELEVENLABS_STT_MODEL_ID: str = "scribe_v1"
    TAVILY_API_KEY: str = ""
    GITHUB_TOKEN: str = ""
    DATABASE_URL: str = "sqlite+aiosqlite:///./ark.db"
    CODE_MODE_TIMEOUT_SEC: int = 10


settings = Settings()
