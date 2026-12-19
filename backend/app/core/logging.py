# Developer: Nawfal Aadil S (Co-Founder)
"""Logging setup for House of Ravana FastAPI backend."""

from __future__ import annotations

import logging
import sys

from app.core.config import settings


def configure_logging() -> None:
    level_name = "DEBUG" if settings.DEBUG else settings.LOG_LEVEL.upper()
    level = getattr(logging, level_name, logging.INFO)

    formatter = logging.Formatter("[%(asctime)s] %(levelname)s %(name)s: %(message)s")
    security_formatter = logging.Formatter("[%(asctime)s] SECURITY %(levelname)s %(name)s: %(message)s")

    stream_handler = logging.StreamHandler(sys.stdout)
    stream_handler.setFormatter(formatter)

    security_handler = logging.StreamHandler(sys.stdout)
    security_handler.setFormatter(security_formatter)

    for name in ("cassie", "cassie.health"):
        log = logging.getLogger(name)
        log.setLevel(level)
        if not log.handlers:
            log.addHandler(stream_handler)
        log.propagate = False

    sec_log = logging.getLogger("cassie.security")
    sec_log.setLevel(logging.INFO)
    if not sec_log.handlers:
        sec_log.addHandler(security_handler)
    sec_log.propagate = False
