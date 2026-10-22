@echo off
setlocal
set SERVE_FRONTEND=true
set OCR_SERVICE_URL=http://127.0.0.1:8000
set OCR_MOCK_MODE=false
set FRONTEND_DIST_PATH=C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\backend\server\dist\public
cd /d "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\backend\server"
node dist/server.js >> "C:\Users\Vinod Anant Sawant\Desktop\Hardik\Productive work\College Project pdfs\Vibe Coders\orc project\orc project\.showcase\logs\backend.log" 2>&1
