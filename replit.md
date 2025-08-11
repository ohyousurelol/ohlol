# Echo Discord Bot

## Overview

This is a comprehensive Discord bot built with Discord.js v14 that provides 37 professional-grade commands across Text & Communication, Server Tools, and Moderation categories. The bot includes advanced text processing (binary/base64 conversion, mocking), comprehensive server management tools (user info, invite creation, member statistics), extensive moderation capabilities (kick/ban/timeout, channel management, warning system), and a unique custom status system.

The bot is optimized for zero-lag performance with efficient memory management, batch operations, and comprehensive error handling. It's production-ready and designed for easy deployment on free hosting platforms like Railway and Render.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Core Application Structure
- **Entry Point**: `bot.js` - Single-file architecture containing all bot logic
- **Configuration**: Uses dotenv for environment variable management (DISCORD_TOKEN, CLIENT_ID)
- **Command System**: Modern Discord.js v14 slash command implementation with comprehensive command definitions

### Bot Architecture Pattern
- **Event-driven Design**: Built around Discord.js event handlers (ready, interactionCreate, messageCreate)
- **Stateful Memory Storage**: Uses JavaScript Map for storing custom user statuses per server (in-memory only)
- **Modular Command Handling**: Commands are defined as SlashCommandBuilder objects with validation and permission checks
- **Error-first Design**: Comprehensive try-catch blocks around all operations with graceful error handling

### Permission & Security Model
- **Role-based Access**: Moderation commands require specific Discord permissions (Manage Messages, Manage Channels)
- **Dual Permission Validation**: Checks both user permissions and bot permissions before executing commands
- **Server Context Validation**: Guild-only commands properly validated to prevent DM execution
- **Rate Limiting Protection**: Built-in Discord.js rate limiting with error handling

### Discord Integration Architecture
- **Gateway Intents**: Minimal required intents (Guilds, GuildMessages, MessageContent) for security
- **Slash Command Registration**: Automatic command registration with Discord API on startup
- **Deferred Responses**: Long-running operations use deferred replies to prevent timeout errors
- **Embed Rich Responses**: Server info and polls use Discord embeds for enhanced presentation

### Data Management
- **Transient State**: Custom statuses stored in memory using Map data structure
- **No Persistent Storage**: Currently no database integration - all data is session-based
- **Server-scoped Data**: Status data is isolated per Discord guild to prevent cross-server conflicts

### Error Handling Strategy
- **Startup Validation**: Environment variable validation prevents runtime failures
- **Graceful Degradation**: API failures handled with user-friendly error messages
- **Comprehensive Logging**: All errors logged for debugging while maintaining user experience
- **Follow-up Error Protection**: Secondary error handling for cases where initial error responses fail

## External Dependencies

### Core Runtime Dependencies
- **discord.js v14.21.0**: Primary Discord API wrapper and bot framework
- **dotenv v17.2.1**: Environment variable configuration management

### Discord API Integration
- **Discord Developer Portal**: Bot token and client ID management
- **Discord Gateway**: Real-time event streaming and command handling
- **Discord REST API**: Slash command registration and message operations

### Hosting Platform Support
- **Railway**: Primary recommended hosting platform with GitHub integration
- **Render**: Alternative hosting option with automatic deployments
- **Heroku**: Legacy support (paid tier only)
- **Self-hosting**: Local development and always-on computer deployment

### Development & Deployment Tools
- **Node.js Runtime**: JavaScript execution environment
- **NPM Package Manager**: Dependency management and script execution
- **GitHub Integration**: Version control and automated deployment triggers
- **Environment Variables**: Secure token and configuration management