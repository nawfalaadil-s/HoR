"""Trace the remaining home + culture failures with full stack traces."""
import os, sys, traceback

import django

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    pass

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
django.setup()

from cassie.user_bridge import resolve_user_identifier  # noqa: E402
from cassie.unified_living_experience_views import UnifiedLivingExperience  # noqa: E402
from cassie.civilization_system import CivilizationSystem  # noqa: E402

u = resolve_user_identifier("dad7b386-69d3-48bc-b6db-db7486d9630b")
print("user:", u)

print("\n== home ==")
try:
    exp = UnifiedLivingExperience(u)
    home = exp.get_kingdom_home()
    print("OK home", {k: (v if not hasattr(v, '__len__') else 'len=' + str(len(v))) for k, v in list(home.items())[:12]})
except Exception:
    traceback.print_exc()

print("\n== culture ==")
try:
    civ = CivilizationSystem()
    culture = civ.get_community_identity()
    print("OK culture keys:", list(culture.keys())[:20])
except Exception:
    traceback.print_exc()

print("\nDONE")