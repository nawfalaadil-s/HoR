# Backend Dockerfile - House of Ravana Digital Sanctuary
FROM python:3.11-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_NO_CACHE_DIR=1
ENV PIP_DISABLE_PIP_VERSION_CHECK=1

# Set work directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --upgrade pip && \
    pip install -r requirements.txt

# Copy project
COPY . .

# Collect static files
RUN python manage.py collectstatic --noinput

# Create health check script
RUN echo '#!/usr/bin/env python\nimport sys\nimport django\nfrom django.conf import settings\n\ntry:\n    django.setup()\n    from django.db import connection\n    cursor = connection.cursor()\n    cursor.execute("SELECT 1")\n    print("OK")\n    sys.exit(0)\nexcept Exception as e:\n    print(f"ERROR: {e}")\n    sys.exit(1)' > /app/health_check.py && \
    chmod +x /app/health_check.py

# Run as non-root user
RUN useradd -m -u 1000 django && \
    chown -R django:django /app
USER django

# Expose port
EXPOSE 8000

# Start command
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "4", "--timeout", "120"]

</parameter>
<task_progress>
- [x] Examine project structure
- [x] Check existing tests
- [x] Check Docker/CI/CD setup
- [x] Document verification status
- [x] Create comprehensive report
- [x] Create Docker configuration
- [ ] Create CI/CD pipeline
- [ ] Create health checks
- [ ] Create monitoring setup
- [ ] Final QA
</task_progress>
</write_to_file>