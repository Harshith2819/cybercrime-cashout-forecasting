# Database Design

The optional MySQL schema stores uploaded-file metadata, prediction outputs and alerts. The current FastAPI demo uses CSV files and in-memory processing; use this schema only if you later need persistent project records. Import with `mysql -u root -p < schema.sql`.
