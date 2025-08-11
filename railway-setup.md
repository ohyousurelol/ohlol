# Railway Deployment Guide - Step by Step

## Quick Setup (5 minutes)

### Step 1: Push Your Code to GitHub
1. Go to [github.com](https://github.com) and create a new repository
2. Name it something like "discord-bot" or "echo-bot"
3. Make it **public** (easier for deployment)
4. Don't initialize with README (we already have files)

### Step 2: Upload Your Code to GitHub
Since you're on Replit, you can:
- Download your project as a zip file
- Extract and upload all files to your GitHub repository
- OR use Replit's built-in GitHub integration

**Files to upload:**
- `bot.js` (main bot code)
- `package.json` (dependencies)
- `Procfile` (tells Railway how to start your bot)
- `README.md` (documentation)
- `.gitignore` (excludes node_modules and .env)

**Important:** DO NOT upload your `.env` file - it contains your secret tokens!

### Step 3: Deploy to Railway
1. Go to [railway.app](https://railway.app)
2. Click "Start a New Project"
3. Sign in with GitHub
4. Click "Deploy from GitHub repo"
5. Select your discord bot repository
6. Railway will automatically detect it's a Node.js project

### Step 4: Add Environment Variables
1. In your Railway project dashboard, click on your service
2. Go to "Variables" tab
3. Add these variables:
   - `DISCORD_TOKEN` = (paste your bot token here)
   - `CLIENT_ID` = (paste your application ID here)

### Step 5: Deploy!
- Railway automatically builds and deploys your bot
- Your bot will be online 24/7 for free!
- Check the "Deployments" tab to see the build status

## Your Bot is Railway-Ready!

Your bot already has everything needed for Railway:
- ✅ `Procfile` with `web: node bot.js`
- ✅ `package.json` with proper start script
- ✅ Error handling and logging
- ✅ Environment variable configuration

## Free Tier Benefits
- **$5 monthly credit** (usually covers 24/7 bot hosting)
- **512MB RAM** (plenty for Discord bots)
- **Always-on hosting** (no sleeping)
- **Automatic deployments** from GitHub
- **Built-in logging** and monitoring

## After Deployment
Once deployed, your bot will:
- Start automatically
- Connect to Discord
- Register all slash commands
- Run continuously 24/7
- Auto-restart if it crashes
- Show logs in Railway dashboard

## Troubleshooting
- **Build failed?** Check the logs in Railway dashboard
- **Bot offline?** Verify your DISCORD_TOKEN and CLIENT_ID
- **Commands not working?** Wait 1-5 minutes for Discord to update

Your bot is production-ready and optimized for Railway hosting!