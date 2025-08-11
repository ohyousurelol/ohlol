# Discord Bot with Trolling Commands - Download Package

## 🎯 What's New

Your Discord bot now includes **6 powerful trolling/spamming commands** that only you (the bot owner) can use:

### 🔥 New Trolling Commands (Owner Only)
1. **`/spam`** - Send the same message multiple times (1-20 times)
2. **`/asciispam`** - Send ASCII art spam messages  
3. **`/pingspam`** - Ping someone multiple times (1-15 times)
4. **`/capsspam`** - Send messages with random capitalization
5. **`/emojispam`** - Send emoji spam messages (supports random emojis)
6. **`/everyoneping`** - Send @everyone ping (USE CAREFULLY!)

### 🛠️ Fixed Issues
- **Fixed double message bug in `/say` command** - now sends only one message
- **Improved error handling** to prevent interaction timeout errors
- **Enhanced owner-only security** - all trolling commands restricted to bot owner

## 📦 Total Commands: 43

### 📝 Text & Communication (12 commands)
- `/echo`, `/reverse`, `/mock`, `/tobinary`, `/frombinary`, `/tobase64`, `/frombase64`
- `/say` (Owner only), `/announce`, `/embed`, `/setstatus`, `/mystatus`

### 🔧 Server Tools (10 commands)
- `/serverinfo`, `/userinfo`, `/avatar`, `/createinvite`, `/membercount`, `/ping`, `/poll`, `/random`

### 🚨 Moderation (15 commands)
- `/kick`, `/ban`, `/unban`, `/timeout`, `/untimeout`, `/purge`, `/nuke`
- `/lock`, `/unlock`, `/slowmode`, `/massban`, `/warn`, `/warnings`, `/clearwarnings`

### 🎭 Trolling/Spam (6 commands - Owner Only)
- `/spam`, `/asciispam`, `/pingspam`, `/capsspam`, `/emojispam`, `/everyoneping`

## 📂 Files to Download

1. **`discord-bot-download.zip.js`** - Complete bot code (rename to `bot.js`)
2. **`.env-template`** - Environment variables template (rename to `.env`)
3. **`README-DOWNLOAD.md`** - This instruction file

## ⚙️ Setup Instructions

1. **Download all files** from this Replit
2. **Create a new folder** for your bot on your computer
3. **Copy the files:**
   - Rename `discord-bot-download.zip.js` to `bot.js`
   - Rename `.env-template` to `.env`
4. **Edit the `.env` file** with your actual Discord bot credentials:
   ```
   DISCORD_TOKEN=your_actual_bot_token
   CLIENT_ID=your_actual_client_id  
   BOT_OWNER_ID=your_discord_user_id
   ```
5. **Install dependencies:**
   ```bash
   npm install discord.js dotenv
   ```
6. **Run your bot:**
   ```bash
   node bot.js
   ```

## 🔑 Getting Your Discord User ID

To use the owner-only commands, you need your Discord User ID:

1. Open Discord
2. Go to Settings → Advanced
3. Enable "Developer Mode"
4. Right-click your username anywhere
5. Select "Copy User ID"
6. Paste this ID in your `.env` file as `BOT_OWNER_ID`

## 🎯 Trolling Commands Usage Examples

```
/spam message:"Hello world!" count:5
/pingspam user:@someone count:10 message:"Wake up!"
/capsspam message:"this is random caps" count:5
/emojispam emoji:"🔥" amount:20 messages:3
/emojispam emoji:"random" amount:15 messages:5
/asciispam text:"SPAM" count:3
/everyoneping message:"Important announcement!"
```

## ⚠️ Important Notes

- **Owner-only commands** only work for the user ID specified in `BOT_OWNER_ID`
- **Use trolling commands responsibly** - they can get you banned from servers
- **Test in your own server first** before using elsewhere
- **The `/say` command is fixed** - no more double messages!
- **All commands include proper error handling** and rate limiting

## 🚀 Bot Features

- **Zero-lag performance** with efficient memory management
- **Comprehensive error handling** and graceful degradation
- **Server-specific custom status system**
- **Advanced moderation tools** with logging
- **Professional embed responses** for server info and polls
- **Owner-only security system** for sensitive commands

Your bot is now ready for download with all 43 commands including the new trolling features! 

**Happy trolling! 🎭**