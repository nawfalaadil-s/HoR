import subprocess
import sys
import os

results = {}

# Frontend build
frontend_dir = r"d:\W\HoR\House of Ravana\frontend"
print("=== FRONTEND BUILD (tsc --noEmit) ===")
r = subprocess.run(["npx", "tsc", "--noEmit"], cwd=frontend_dir, capture_output=True, text=True, shell=True)
print("STDOUT:", r.stdout)
print("STDERR:", r.stderr)
print("RC:", r.returncode)
results['tsc'] = r.returncode

print("\n=== FRONTEND BUILD (vite build) ===")
r = subprocess.run(["npx", "vite", "build"], cwd=frontend_dir, capture_output=True, text=True, shell=True)
print("STDOUT:", r.stdout)
print("STDERR:", r.stderr)
print("RC:", r.returncode)
results['vite'] = r.returncode

# Backend check
backend_dir = r"d:\W\HoR\House of Ravana\backend"
print("\n=== BACKEND CHECK ===")
r = subprocess.run(["python", "manage.py", "check"], cwd=backend_dir, capture_output=True, text=True, shell=True)
print("STDOUT:", r.stdout)
print("STDERR:", r.stderr)
print("RC:", r.returncode)
results['django'] = r.returncode

print("\n=== SUMMARY ===")
print(results)
