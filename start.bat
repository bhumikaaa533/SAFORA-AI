@echo off
echo Starting Safora AI Ecosystem...
cd backend
npm install
start npm start
echo Backend started on http://localhost:3000
echo Opening frontend...
timeout /t 3
start http://localhost:3000
echo Done!
