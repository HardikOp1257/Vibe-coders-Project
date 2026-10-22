@echo off
setlocal
set OCR_MOCK_MODE=false
set TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
cd /d "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\backend\ai-service"
"C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\backend\ai-service\.venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000 >> "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\.showcase\logs\ai-service.log" 2>&1
