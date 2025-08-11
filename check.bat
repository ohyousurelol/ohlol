@echo off
echo.
echo ========================================
echo    DISCORD BOT - ERROR CHECK TOOL
echo ========================================
echo.

echo [1/4] Checking if Node.js is installed...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is NOT installed!
    echo Please download and install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
) else (
    echo ✅ Node.js is installed
)

echo.
echo [2/4] Checking if dependencies are installed...
if not exist "node_modules" (
    echo ❌ Dependencies not installed!
    echo Running: npm install
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install dependencies!
        pause
        exit /b 1
    )
    echo ✅ Dependencies installed successfully
) else (
    echo ✅ Dependencies are installed
)

echo.
echo [3/4] Checking environment configuration...
if not exist ".env" (
    echo ❌ .env file is missing!
    echo Please create .env file with:
    echo DISCORD_TOKEN=your_bot_token_here
    echo CLIENT_ID=your_client_id_here
    echo.
    pause
    exit /b 1
) else (
    echo ✅ .env file exists
)

echo.
echo [4/4] Checking bot code for syntax errors...
node --check bot.js
if %errorlevel% neq 0 (
    echo ❌ Syntax errors found in bot.js!
    pause
    exit /b 1
) else (
    echo ✅ No syntax errors found
)

echo.
echo ========================================
echo    ✅ ALL CHECKS PASSED!
echo ========================================
echo.
echo Your Discord bot is ready to run!
echo.
echo Next steps:
echo 1. Configure your .env file with real tokens
echo 2. Run 'npm start' or double-click start.bat
echo 3. Invite bot to your Discord server
echo.
pause
