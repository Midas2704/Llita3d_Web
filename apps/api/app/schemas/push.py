from pydantic import BaseModel, Field


class RegistrarPushTokenRequest(BaseModel):
    token: str = Field(min_length=1, max_length=255)
    plataforma: str = Field(default="android", max_length=20)
