@echo off
setlocal
cd /d "%~dp0"
set "PROJECT_PYTHON=C:\Users\Harshith\AppData\Local\Python\pythoncore-3.14-64\python.exe"

if exist "%PROJECT_PYTHON%" (
  "%PROJECT_PYTHON%" -m uvicorn main:app --reload --port 8000
  exit /b %errorlevel%
)

py -m uvicorn main:app --reload --port 8000
