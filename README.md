# Echo Discord Bot

A feature-rich Discord bot with multiple fun commands and slash command support.

## 🌟 Features

### 💬 **Communication Commands**
- **`/echo`** - Echo back any message (with optional private mode)
- **`/reverse`** - Reverse any text
- **`/quote`** - Get random inspirational quotes

### 🎲 **Fun & Utility Commands**
- **`/random`** - Generate random numbers with custom range
- **`/ping`** - Check bot latency and API response time
- **`/serverinfo`** - Get detailed server information with embed
- **`/poll`** - Create yes/no polls with reaction voting

### 🛡️ **Moderation Commands** (Requires Permissions)
- **`/purge`** - Delete 1-100 messages at once (Manage Messages required)
- **`/nuke`** - Delete ALL messages by recreating the channel (Manage Channels required)

### ✨ **Custom Status System**
- **`/setstatus`** - Set a custom status that appears with every message you send
- **`/mystatus`** - View your current custom status
- **Auto-display** - Your status automatically appears when you send messages

### 🔧 **Technical Features**
- Built with Discord.js v14
- Slash command support
- Permission-based moderation
- Error handling and logging
- **Free hosting options available!**

## Setup Instructions

### 1. Create a Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name (e.g., "Echo Bot")
3. Go to the "Bot" section in the left sidebar
4. Click "Add Bot"
5. Copy the bot token (keep this secret!)

### 2. Get Your Client ID

1. In the Discord Developer Portal, go to "General Information"
2. Copy the "Application ID" (this is your CLIENT_ID)

### 3. Configure the Bot

1. Open the `.env` file
2. Replace `your_bot_token_here` with your actual bot token
3. Replace `your_client_id_here` with your actual client ID

### 4. Install Dependencies

```bash
npm install
