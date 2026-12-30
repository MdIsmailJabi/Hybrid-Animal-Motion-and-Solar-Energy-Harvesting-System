from pydantic import BaseModel, Field
from typing import Literal

class StartRequest(BaseModel):
    mode: Literal["manual", "auto"] = "auto"
    speed: float = Field(default=1.0, ge=0.25, le=20)
    seed: int = 42

class ControlRequest(BaseModel):
    activity: float | None = Field(default=None, ge=0, le=1)
    gait_frequency_hz: float | None = Field(default=None, ge=0.2, le=3.5)
    cloud_cover: float | None = Field(default=None, ge=0, le=1)
    load_power_w: float | None = Field(default=None, ge=0, le=100)
    mode: Literal["manual", "auto"] | None = None
    speed: float | None = Field(default=None, ge=0.25, le=20)
