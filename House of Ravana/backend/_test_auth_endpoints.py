#!/usr/bin/env python
"""
Test 7 endpoints with authentication via RequestFactory.
This mimics HTTP requests with Bearer token authentication.
"""

import os
import sys
import django
import json
from datetime import datetime, timezone

# Set debug mode before importing Django settings
os.environ['DJANGO_DEBUG'] = 'True'
os.environ['DJANGO_SECRET_KEY'] = 'test-secret-key'

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import RequestFactory
from django.contrib.auth.models import User
from cassie.auth import JWTManager
from cassie.memory_views import contribution_metrics
from cassie.legacy_views import member_legacy
from cassie.kingdom_engine_views import personal_legend
from cassie.unified_living_experience_views import (
    kingdom_home_unified, cassie_moment_unified, 
    kingdom_culture_unified, legacy_report_unified
)

# Create/get UAT user
uat_user, _ = User.objects.get_or_create(
    username='uatuser2609051628',
    defaults={'email': 'uat@test.com', 'is_active': True}
)
print(f"UAT user resolved: {uat_user} (id={uat_user.id})")

# Create valid JWT token
access_token = JWTManager.create_access_token(uat_user.id, uat_user.username, ['user'])
print(f"\nGenerated JWT token: {access_token[:50]}...")

# RequestFactory for making requests
rf = RequestFactory()

# Test endpoints with authentication
endpoints = [
    ('home', kingdom_home_unified, {'user_id': str(uat_user.id)}),
    ('contributions/metrics', contribution_metrics, {'user_id': str(uat_user.id)}),
    ('member-legacy', member_legacy, {'user_id': str(uat_user.id)}),
    ('personal-legend', personal_legend, {'user_id': str(uat_user.id)}),
    ('cassie-moment', cassie_moment_unified, {'user_id': str(uat_user.id), 'moment_type': 'surprise'}),
    ('culture', kingdom_culture_unified, {'user_id': str(uat_user.id)}),
    ('legacy-report', legacy_report_unified, {'user_id': str(uat_user.id)}),
]

print("\n" + "="*80)
print("TESTING ENDPOINTS WITH VALID JWT AUTHENTICATION")
print("="*80)

for endpoint_name, view_func, kwargs in endpoints:
    try:
        # Create GET request with Authorization header
        request = rf.get(f'/api/cassie/{endpoint_name}', HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        # Call the view
        response = view_func(request, **kwargs)
        
        # Parse response
        status = response.status_code
        try:
            body = json.loads(response.content)
            body_preview = json.dumps(body, default=str)[:100]
        except:
            body_preview = str(response.content)[:100]
        
        if status == 200:
            print(f"✅ [OK] {endpoint_name}: status={status}")
        else:
            print(f"❌ [FAIL] {endpoint_name}: status={status} body={body_preview}")
    except Exception as e:
        print(f"❌ [ERROR] {endpoint_name}: {type(e).__name__}: {str(e)[:100]}")

print("\n" + "="*80)
print("TESTING ENDPOINTS WITHOUT AUTHENTICATION (should return 401)")
print("="*80)

for endpoint_name, view_func, kwargs in endpoints:
    try:
        # Create GET request WITHOUT Authorization header
        request = rf.get(f'/api/cassie/{endpoint_name}')
        
        # Call the view
        response = view_func(request, **kwargs)
        
        # Parse response
        status = response.status_code
        try:
            body = json.loads(response.content)
            error_msg = body.get('error', str(body)[:50])
        except:
            error_msg = str(response.content)[:50]
        
        if status == 401:
            print(f"✅ [OK] {endpoint_name}: status={status} (properly requires auth)")
        else:
            print(f"⚠️  [WARN] {endpoint_name}: status={status} (expected 401) error={error_msg}")
    except Exception as e:
        print(f"❌ [ERROR] {endpoint_name}: {type(e).__name__}: {str(e)[:100]}")

print("\n" + "="*80)
print("TEST COMPLETE")
print("="*80)
