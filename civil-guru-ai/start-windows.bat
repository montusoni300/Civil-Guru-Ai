@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js install nahi hai. https://nodejs.org se install karein, phir dobara chalayein. & pause & exit /b)
start "" http://localhost:3000
node server.js
pause
