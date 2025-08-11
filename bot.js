const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
require('dotenv').config();

// Store custom statuses for each server
const serverStatuses = new Map();

// Store warnings for users (guildId -> userId -> warnings array)
const userWarnings = new Map();

// Bot owner configuration - replace with your Discord user ID
const BOT_OWNER_ID = process.env.BOT_OWNER_ID || 'YOUR_USER_ID_HERE';

// Helper functions for efficient operations
const getColorCode = (color) => {
    const colors = {
        'red': 0xFF0000,
        'green': 0x00FF00,
        'blue': 0x0099FF,
        'yellow': 0xFFFF00,
        'purple': 0x800080,
        'orange': 0xFFA500
    };
    return colors[color] || 0x0099FF;
};

const mockText = (text) => {
    return text.split('').map((char, index) => 
        index % 2 === 0 ? char.toLowerCase() : char.toUpperCase()
    ).join('');
};

const textToBinary = (text) => {
    return text.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
};

const binaryToText = (binary) => {
    try {
        return binary.split(' ').map(bin => String.fromCharCode(parseInt(bin, 2))).join('');
    } catch (error) {
        return null;
    }
};

// Create a new client instance
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds
    ] 
});

// Define slash commands
const commands = [
    // Echo command
    new SlashCommandBuilder()
        .setName('echo')
        .setDescription('Echoes back your message')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('The message to echo back')
                .setRequired(true)
        )
        .addBooleanOption(option =>
            option.setName('private')
                .setDescription('Make the echo private (only you can see it)')
                .setRequired(false)
        ),

    // Reverse text command
    new SlashCommandBuilder()
        .setName('reverse')
        .setDescription('Reverses your text')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to reverse')
                .setRequired(true)
        ),

    // Random number command
    new SlashCommandBuilder()
        .setName('random')
        .setDescription('Generate a random number')
        .addIntegerOption(option =>
            option.setName('min')
                .setDescription('Minimum number (default: 1)')
                .setRequired(false)
        )
        .addIntegerOption(option =>
            option.setName('max')
                .setDescription('Maximum number (default: 100)')
                .setRequired(false)
        ),

    // Ping command
    new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency'),

    // Server info command
    new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Get information about this server'),

    // Quote command
    new SlashCommandBuilder()
        .setName('quote')
        .setDescription('Get a random inspirational quote'),

    // Poll command
    new SlashCommandBuilder()
        .setName('poll')
        .setDescription('Create a simple yes/no poll')
        .addStringOption(option =>
            option.setName('question')
                .setDescription('The poll question')
                .setRequired(true)
        ),

    // Purge command (moderation)
    new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete multiple messages at once')
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to delete (1-100)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(100)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // Nuke command (delete all messages)
    new SlashCommandBuilder()
        .setName('nuke')
        .setDescription('⚠️ Delete ALL messages in this channel (creates new channel)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    // Custom status command
    new SlashCommandBuilder()
        .setName('setstatus')
        .setDescription('Set a custom status that appears with every message')
        .addStringOption(option =>
            option.setName('status')
                .setDescription('Your custom status message (leave empty to remove)')
                .setRequired(false)
        ),

    // View current status
    new SlashCommandBuilder()
        .setName('mystatus')
        .setDescription('View your current custom status'),

    // === TEXT & COMMUNICATION COMMANDS ===
    
    // Announce command
    new SlashCommandBuilder()
        .setName('announce')
        .setDescription('Send a styled announcement')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Announcement message')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('color')
                .setDescription('Embed color')
                .setRequired(false)
                .addChoices(
                    { name: 'Red', value: 'red' },
                    { name: 'Green', value: 'green' },
                    { name: 'Blue', value: 'blue' },
                    { name: 'Yellow', value: 'yellow' },
                    { name: 'Purple', value: 'purple' },
                    { name: 'Orange', value: 'orange' }
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // Say command (make bot speak) - Owner only
    new SlashCommandBuilder()
        .setName('say')
        .setDescription('Make the bot say something (Owner only)')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('What the bot should say')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to send message to')
                .setRequired(false)
        ),

    // Embed command
    new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Create a custom embed message')
        .addStringOption(option =>
            option.setName('title')
                .setDescription('Embed title')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('description')
                .setDescription('Embed description')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('color')
                .setDescription('Embed color (hex code like #FF0000)')
                .setRequired(false)
        )
        .addStringOption(option =>
            option.setName('thumbnail')
                .setDescription('Thumbnail URL')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // Mock text command
    new SlashCommandBuilder()
        .setName('mock')
        .setDescription('cOnVeRt TeXt To MoCkInG cAsE')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to mock')
                .setRequired(true)
        ),

    // Binary translate
    new SlashCommandBuilder()
        .setName('binary')
        .setDescription('Convert text to/from binary')
        .addStringOption(option =>
            option.setName('input')
                .setDescription('Text or binary to convert')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('mode')
                .setDescription('Convert to binary or from binary')
                .setRequired(true)
                .addChoices(
                    { name: 'To Binary', value: 'encode' },
                    { name: 'From Binary', value: 'decode' }
                )
        ),

    // Base64 encode/decode
    new SlashCommandBuilder()
        .setName('base64')
        .setDescription('Encode or decode base64 text')
        .addStringOption(option =>
            option.setName('input')
                .setDescription('Text to encode/decode')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('mode')
                .setDescription('Encode or decode')
                .setRequired(true)
                .addChoices(
                    { name: 'Encode', value: 'encode' },
                    { name: 'Decode', value: 'decode' }
                )
        ),

    // === SERVER TOOLS ===
    
    // User info command
    new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('Get detailed information about a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to get info about (leave empty for yourself)')
                .setRequired(false)
        ),

    // Avatar command
    new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Display user avatar')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to get avatar of (leave empty for yourself)')
                .setRequired(false)
        ),

    // Channel info
    new SlashCommandBuilder()
        .setName('channelinfo')
        .setDescription('Get information about current or specified channel')
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to get info about (leave empty for current)')
                .setRequired(false)
        ),

    // Role info
    new SlashCommandBuilder()
        .setName('roleinfo')
        .setDescription('Get information about a role')
        .addRoleOption(option =>
            option.setName('role')
                .setDescription('Role to get information about')
                .setRequired(true)
        ),

    // Invite command
    new SlashCommandBuilder()
        .setName('invite')
        .setDescription('Create an invite link for this server')
        .addIntegerOption(option =>
            option.setName('max_uses')
                .setDescription('Maximum number of uses (0 = unlimited)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(100)
        )
        .addIntegerOption(option =>
            option.setName('max_age')
                .setDescription('Invite duration in minutes (0 = never expires)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(10080)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.CreateInstantInvite),

    // Bot info
    new SlashCommandBuilder()
        .setName('botinfo')
        .setDescription('Get information about this bot'),

    // Member count
    new SlashCommandBuilder()
        .setName('membercount')
        .setDescription('Show server member statistics'),

    // === MODERATION COMMANDS ===
    
    // Kick command
    new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to kick')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for kicking')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

    // Ban command
    new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to ban')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for banning')
                .setRequired(false)
        )
        .addIntegerOption(option =>
            option.setName('delete_days')
                .setDescription('Days of messages to delete (0-7)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(7)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    // Unban command
    new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a user from the server')
        .addStringOption(option =>
            option.setName('user_id')
                .setDescription('User ID to unban')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for unbanning')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    // Timeout command
    new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to timeout')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('duration')
                .setDescription('Timeout duration in minutes')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(40320)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for timeout')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    // Remove timeout
    new SlashCommandBuilder()
        .setName('untimeout')
        .setDescription('Remove timeout from a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to remove timeout from')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for removing timeout')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    // Lock channel
    new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock the current channel (prevent sending messages)')
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for locking')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    // Unlock channel
    new SlashCommandBuilder()
        .setName('unlock')
        .setDescription('Unlock the current channel')
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for unlocking')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    // Slowmode
    new SlashCommandBuilder()
        .setName('slowmode')
        .setDescription('Set channel slowmode')
        .addIntegerOption(option =>
            option.setName('seconds')
                .setDescription('Slowmode duration in seconds (0 to disable)')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(21600)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for slowmode')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    // Mass ban (ban multiple users)
    new SlashCommandBuilder()
        .setName('massban')
        .setDescription('Ban multiple users by ID (separate with commas)')
        .addStringOption(option =>
            option.setName('user_ids')
                .setDescription('User IDs to ban (comma separated)')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for mass ban')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    // Warn system
    new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to warn')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Warning reason')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // View warnings
    new SlashCommandBuilder()
        .setName('warnings')
        .setDescription('View warnings for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to check warnings for')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // Clear warnings
    new SlashCommandBuilder()
        .setName('clearwarnings')
        .setDescription('Clear all warnings for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to clear warnings for')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    // === TROLLING/SPAMMING COMMANDS (OWNER ONLY) ===
    
    // Spam command - send same message multiple times
    new SlashCommandBuilder()
        .setName('spam')
        .setDescription('Send the same message multiple times (Owner only)')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Message to spam')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('Number of times to send (1-20)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(20)
        )
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Channel to spam in')
                .setRequired(false)
        ),

    // ASCII spam - send big ASCII text
    new SlashCommandBuilder()
        .setName('asciispam')
        .setDescription('Send ASCII art message spam (Owner only)')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to convert to ASCII')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('How many times to send (1-10)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10)
        ),

    // Ping spam - mention someone multiple times
    new SlashCommandBuilder()
        .setName('pingspam')
        .setDescription('Ping someone multiple times (Owner only)')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to ping')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('Number of pings (1-15)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(15)
        )
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Message with the pings')
                .setRequired(false)
        ),

    // Random caps spam
    new SlashCommandBuilder()
        .setName('capsspam')
        .setDescription('Send message with random capitalization spam (Owner only)')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Message to randomize caps')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('count')
                .setDescription('How many variations to send (1-10)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(10)
        ),

    // Emoji spam
    new SlashCommandBuilder()
        .setName('emojispam')
        .setDescription('Send emoji spam messages (Owner only)')
        .addStringOption(option =>
            option.setName('emoji')
                .setDescription('Emoji to spam (or "random" for random emojis)')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of emojis per message (1-50)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(50)
        )
        .addIntegerOption(option =>
            option.setName('messages')
                .setDescription('Number of messages to send (1-10)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10)
        ),

    // Everyone ping (dangerous)
    new SlashCommandBuilder()
        .setName('everyoneping')
        .setDescription('Send @everyone ping with message (Owner only - USE CAREFULLY)')
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Message to send with @everyone')
                .setRequired(true)
        )
];

// Register slash commands
async function registerCommands() {
    if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
        console.error('❌ Missing DISCORD_TOKEN or CLIENT_ID in .env file!');
        console.error('📝 Please configure your .env file with your Discord bot credentials.');
        process.exit(1);
    }

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    
    try {
        console.log('🔄 Started refreshing application (/) commands...');
        
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands.map(command => command.toJSON()) }
        );
        
        console.log('✅ Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error('❌ Error registering commands:', error);
        if (error.code === 50001) {
            console.error('🔑 Invalid bot token! Check your DISCORD_TOKEN in .env file.');
        } else if (error.code === 10002) {
            console.error('🔍 Invalid CLIENT_ID! Check your CLIENT_ID in .env file.');
        }
        process.exit(1);
    }
}

// When the client is ready, run this code
client.once('ready', async () => {
    console.log(`✅ Bot is online! Logged in as ${client.user.tag}`);
    console.log(`📊 Serving ${client.guilds.cache.size} servers`);
    await registerCommands();
});

// Handle slash command interactions
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const { commandName } = interaction;

    try {
        switch (commandName) {
            case 'echo': {
                const message = interaction.options.getString('message');
                const isPrivate = interaction.options.getBoolean('private') || false;
                
                await interaction.reply({
                    content: `🔊 **Echo:** ${message}`,
                    ephemeral: isPrivate
                });
                
                console.log(`Echoed message: "${message}" for user ${interaction.user.tag}`);
                break;
            }

            case 'reverse': {
                const text = interaction.options.getString('text');
                const reversed = text.split('').reverse().join('');
                
                await interaction.reply({
                    content: `🔄 **Reversed:** ${reversed}`,
                    ephemeral: false
                });
                break;
            }

            case 'random': {
                const min = interaction.options.getInteger('min') || 1;
                const max = interaction.options.getInteger('max') || 100;
                
                if (min >= max) {
                    await interaction.reply({
                        content: '❌ Minimum number must be less than maximum!',
                        ephemeral: true
                    });
                    return;
                }
                
                const randomNum = Math.floor(Math.random() * (max - min + 1)) + min;
                
                await interaction.reply({
                    content: `🎲 **Random Number:** ${randomNum} (between ${min} and ${max})`
                });
                break;
            }

            case 'ping': {
                const sent = await interaction.reply({
                    content: 'Pinging...',
                    fetchReply: true
                });
                
                const timeDiff = sent.createdTimestamp - interaction.createdTimestamp;
                
                await interaction.editReply({
                    content: `🏓 **Pong!**\n📡 Latency: ${timeDiff}ms\n💓 API Latency: ${Math.round(client.ws.ping)}ms`
                });
                break;
            }

            case 'serverinfo': {
                const guild = interaction.guild;
                if (!guild) {
                    await interaction.reply({
                        content: '❌ This command can only be used in a server!',
                        ephemeral: true
                    });
                    return;
                }

                const embed = new EmbedBuilder()
                    .setColor(0x0099FF)
                    .setTitle(`📊 ${guild.name} Server Info`)
                    .setThumbnail(guild.iconURL() || null)
                    .addFields([
                        { name: '👑 Owner', value: `<@${guild.ownerId}>`, inline: true },
                        { name: '👥 Members', value: guild.memberCount.toString(), inline: true },
                        { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: false },
                        { name: '🆔 Server ID', value: guild.id, inline: true },
                        { name: '📍 Region', value: guild.preferredLocale || 'Unknown', inline: true }
                    ])
                    .setTimestamp();
                
                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'quote': {
                const quotes = [
                    "The only way to do great work is to love what you do. - Steve Jobs",
                    "Innovation distinguishes between a leader and a follower. - Steve Jobs",
                    "Life is what happens to you while you're busy making other plans. - John Lennon",
                    "The future belongs to those who believe in the beauty of their dreams. - Eleanor Roosevelt",
                    "It is during our darkest moments that we must focus to see the light. - Aristotle",
                    "Success is not final, failure is not fatal: it is the courage to continue that counts. - Winston Churchill",
                    "The only impossible journey is the one you never begin. - Tony Robbins",
                    "In the middle of difficulty lies opportunity. - Albert Einstein",
                    "Believe you can and you're halfway there. - Theodore Roosevelt",
                    "The best time to plant a tree was 20 years ago. The second best time is now. - Chinese Proverb"
                ];
                
                const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
                
                await interaction.reply({
                    content: `💭 **Daily Inspiration:**\n*${randomQuote}*`
                });
                break;
            }

            case 'poll': {
                const question = interaction.options.getString('question');
                
                const pollMessage = await interaction.reply({
                    content: `📊 **Poll:** ${question}\n\nReact with ✅ for Yes or ❌ for No!`,
                    fetchReply: true
                });
                
                await pollMessage.react('✅');
                await pollMessage.react('❌');
                break;
            }

            case 'purge': {
                const amount = interaction.options.getInteger('amount');
                
                // Check if user has permission
                if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                    await interaction.reply({
                        content: '❌ You need "Manage Messages" permission to use this command!',
                        ephemeral: true
                    });
                    return;
                }

                // Check if bot has permission
                if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageMessages)) {
                    await interaction.reply({
                        content: '❌ I need "Manage Messages" permission to delete messages!',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    // Defer reply for longer operations
                    await interaction.deferReply({ ephemeral: true });

                    // Fetch messages to delete
                    const messages = await interaction.channel.messages.fetch({ limit: amount });
                    
                    // Filter messages older than 14 days (Discord limitation)
                    const deletableMessages = messages.filter(msg => 
                        Date.now() - msg.createdTimestamp < 14 * 24 * 60 * 60 * 1000
                    );

                    if (deletableMessages.size === 0) {
                        await interaction.editReply({
                            content: '❌ No messages found to delete (messages must be less than 14 days old)!'
                        });
                        return;
                    }

                    // Delete messages
                    if (deletableMessages.size === 1) {
                        await deletableMessages.first().delete();
                    } else {
                        await interaction.channel.bulkDelete(deletableMessages);
                    }

                    await interaction.editReply({
                        content: `🗑️ Successfully deleted ${deletableMessages.size} message(s)!`
                    });
                    
                    console.log(`Purged ${deletableMessages.size} messages in ${interaction.channel.name} by ${interaction.user.tag}`);

                } catch (error) {
                    console.error('Error in purge command:', error);
                    try {
                        await interaction.editReply({
                            content: '❌ An error occurred while deleting messages. This might be due to Discord rate limits or message age restrictions.'
                        });
                    } catch (followUpError) {
                        console.error('Could not send error message:', followUpError);
                    }
                }
                break;
            }

            case 'nuke': {
                // Check if user has permission
                if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                    await interaction.reply({
                        content: '❌ You need "Manage Channels" permission to use this command!',
                        ephemeral: true
                    });
                    return;
                }

                // Check if bot has permission
                if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels)) {
                    await interaction.reply({
                        content: '❌ I need "Manage Channels" permission to nuke channels!',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await interaction.deferReply({ ephemeral: true });

                    const channel = interaction.channel;
                    const channelName = channel.name;
                    const channelType = channel.type;
                    const channelPosition = channel.position;
                    const channelParent = channel.parent;
                    const channelTopic = channel.topic;
                    const channelNSFW = channel.nsfw;
                    const channelRateLimitPerUser = channel.rateLimitPerUser;
                    
                    // Clone the channel
                    const newChannel = await channel.clone({
                        name: channelName,
                        type: channelType,
                        position: channelPosition,
                        parent: channelParent,
                        topic: channelTopic,
                        nsfw: channelNSFW,
                        rateLimitPerUser: channelRateLimitPerUser,
                        reason: `Channel nuked by ${interaction.user.tag}`
                    });

                    // Delete the old channel
                    await channel.delete(`Channel nuked by ${interaction.user.tag}`);

                    // Send confirmation in the new channel
                    await newChannel.send({
                        content: `💥 **Channel Nuked!** 💥\nAll previous messages have been deleted.\nNuked by: ${interaction.user}`
                    });

                    console.log(`Nuked channel #${channelName} by ${interaction.user.tag}`);

                } catch (error) {
                    console.error('Error in nuke command:', error);
                    try {
                        await interaction.editReply({
                            content: '❌ An error occurred while nuking the channel. Make sure I have the proper permissions!'
                        });
                    } catch (followUpError) {
                        console.error('Could not send error message:', followUpError);
                    }
                }
                break;
            }

            case 'setstatus': {
                const status = interaction.options.getString('status');
                const userId = interaction.user.id;
                const guildId = interaction.guild?.id || 'dm';

                if (!serverStatuses.has(guildId)) {
                    serverStatuses.set(guildId, new Map());
                }

                const guildStatuses = serverStatuses.get(guildId);

                if (status) {
                    guildStatuses.set(userId, status);
                    await interaction.reply({
                        content: `✅ Your custom status has been set to: **${status}**`,
                        ephemeral: true
                    });
                    console.log(`Set status for ${interaction.user.tag}: ${status}`);
                } else {
                    guildStatuses.delete(userId);
                    await interaction.reply({
                        content: '✅ Your custom status has been removed!',
                        ephemeral: true
                    });
                    console.log(`Removed status for ${interaction.user.tag}`);
                }
                break;
            }

            case 'mystatus': {
                const userId = interaction.user.id;
                const guildId = interaction.guild?.id || 'dm';
                
                const guildStatuses = serverStatuses.get(guildId);
                const currentStatus = guildStatuses?.get(userId);

                if (currentStatus) {
                    await interaction.reply({
                        content: `✨ Your current status: **${currentStatus}**`,
                        ephemeral: true
                    });
                } else {
                    await interaction.reply({
                        content: '❌ You don\'t have a custom status set. Use `/setstatus` to set one!',
                        ephemeral: true
                    });
                }
                break;
            }

            // === TEXT & COMMUNICATION COMMAND HANDLERS ===

            case 'announce': {
                const message = interaction.options.getString('message');
                const color = interaction.options.getString('color') || 'blue';
                
                const embed = new EmbedBuilder()
                    .setTitle('📢 Announcement')
                    .setDescription(message)
                    .setColor(getColorCode(color))
                    .setFooter({ text: `Announced by ${interaction.user.tag}` })
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                console.log(`Announcement by ${interaction.user.tag}: ${message}`);
                break;
            }

            case 'say': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const message = interaction.options.getString('message');
                const channel = interaction.options.getChannel('channel') || interaction.channel;
                
                try {
                    // Send the message first
                    await channel.send(message);
                    
                    // Then reply to the interaction (only once)
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({
                            content: `✅ Message sent to ${channel}`,
                            ephemeral: true
                        });
                    }
                    
                    console.log(`Say command used by bot owner ${interaction.user.tag}: ${message}`);
                } catch (error) {
                    console.error('Error in say command:', error);
                    if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply({
                            content: '❌ Failed to send message. Check my permissions!',
                            ephemeral: true
                        });
                    }
                }
                break;
            }

            case 'embed': {
                const title = interaction.options.getString('title');
                const description = interaction.options.getString('description');
                const color = interaction.options.getString('color');
                const thumbnail = interaction.options.getString('thumbnail');
                
                const embed = new EmbedBuilder()
                    .setTitle(title)
                    .setDescription(description)
                    .setTimestamp();
                
                if (color) {
                    embed.setColor(parseInt(color.replace('#', ''), 16) || 0x0099FF);
                } else {
                    embed.setColor(0x0099FF);
                }
                
                if (thumbnail) {
                    embed.setThumbnail(thumbnail);
                }

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'mock': {
                const text = interaction.options.getString('text');
                const mocked = mockText(text);
                
                await interaction.reply({
                    content: `🤡 **Mocked:** ${mocked}`
                });
                break;
            }

            case 'binary': {
                const input = interaction.options.getString('input');
                const mode = interaction.options.getString('mode');
                
                if (mode === 'encode') {
                    const binary = textToBinary(input);
                    await interaction.reply({
                        content: `🔢 **Binary:** \`${binary}\``
                    });
                } else {
                    const text = binaryToText(input);
                    if (text) {
                        await interaction.reply({
                            content: `📝 **Text:** ${text}`
                        });
                    } else {
                        await interaction.reply({
                            content: '❌ Invalid binary input!',
                            ephemeral: true
                        });
                    }
                }
                break;
            }

            case 'base64': {
                const input = interaction.options.getString('input');
                const mode = interaction.options.getString('mode');
                
                try {
                    if (mode === 'encode') {
                        const encoded = Buffer.from(input, 'utf8').toString('base64');
                        await interaction.reply({
                            content: `🔒 **Base64 Encoded:** \`${encoded}\``
                        });
                    } else {
                        const decoded = Buffer.from(input, 'base64').toString('utf8');
                        await interaction.reply({
                            content: `🔓 **Base64 Decoded:** ${decoded}`
                        });
                    }
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Invalid base64 input!',
                        ephemeral: true
                    });
                }
                break;
            }

            // === SERVER TOOLS HANDLERS ===

            case 'userinfo': {
                const user = interaction.options.getUser('user') || interaction.user;
                const member = interaction.guild?.members.cache.get(user.id);
                
                const embed = new EmbedBuilder()
                    .setTitle(`👤 User Info: ${user.tag}`)
                    .setThumbnail(user.displayAvatarURL())
                    .addFields([
                        { name: '🆔 User ID', value: user.id, inline: true },
                        { name: '📅 Account Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
                        { name: '🤖 Bot', value: user.bot ? 'Yes' : 'No', inline: true }
                    ])
                    .setColor(0x0099FF)
                    .setTimestamp();
                
                if (member) {
                    embed.addFields([
                        { name: '📥 Joined Server', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>`, inline: true },
                        { name: '🎭 Nickname', value: member.nickname || 'None', inline: true },
                        { name: '🎯 Roles', value: member.roles.cache.filter(role => role.name !== '@everyone').map(role => role.toString()).join(', ') || 'None', inline: false }
                    ]);
                }

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'avatar': {
                const user = interaction.options.getUser('user') || interaction.user;
                
                const embed = new EmbedBuilder()
                    .setTitle(`🖼️ Avatar: ${user.tag}`)
                    .setImage(user.displayAvatarURL({ size: 512 }))
                    .setColor(0x0099FF)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'channelinfo': {
                const channel = interaction.options.getChannel('channel') || interaction.channel;
                
                const embed = new EmbedBuilder()
                    .setTitle(`📋 Channel Info: ${channel.name}`)
                    .addFields([
                        { name: '🆔 Channel ID', value: channel.id, inline: true },
                        { name: '📁 Type', value: channel.type.toString(), inline: true },
                        { name: '📅 Created', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:F>`, inline: true }
                    ])
                    .setColor(0x0099FF)
                    .setTimestamp();
                
                if (channel.topic) {
                    embed.addFields([{ name: '📝 Topic', value: channel.topic, inline: false }]);
                }

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'roleinfo': {
                const role = interaction.options.getRole('role');
                
                const embed = new EmbedBuilder()
                    .setTitle(`🎭 Role Info: ${role.name}`)
                    .addFields([
                        { name: '🆔 Role ID', value: role.id, inline: true },
                        { name: '🎨 Color', value: role.hexColor, inline: true },
                        { name: '👥 Members', value: role.members.size.toString(), inline: true },
                        { name: '📅 Created', value: `<t:${Math.floor(role.createdTimestamp / 1000)}:F>`, inline: true },
                        { name: '🔒 Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
                        { name: '📌 Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true }
                    ])
                    .setColor(role.color || 0x0099FF)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'invite': {
                const maxUses = interaction.options.getInteger('max_uses') || 0;
                const maxAge = interaction.options.getInteger('max_age') || 0;
                
                try {
                    const invite = await interaction.channel.createInvite({
                        maxAge: maxAge * 60,
                        maxUses: maxUses,
                        reason: `Invite created by ${interaction.user.tag}`
                    });
                    
                    const embed = new EmbedBuilder()
                        .setTitle('🔗 Invite Created!')
                        .setDescription(`**Invite Link:** ${invite.url}`)
                        .addFields([
                            { name: '⏰ Expires', value: maxAge === 0 ? 'Never' : `In ${maxAge} minutes`, inline: true },
                            { name: '🎫 Max Uses', value: maxUses === 0 ? 'Unlimited' : maxUses.toString(), inline: true }
                        ])
                        .setColor(0x00FF00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to create invite! Make sure I have the "Create Instant Invite" permission.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'botinfo': {
                const embed = new EmbedBuilder()
                    .setTitle('🤖 Bot Information')
                    .setThumbnail(client.user.displayAvatarURL())
                    .addFields([
                        { name: '🏷️ Bot Name', value: client.user.tag, inline: true },
                        { name: '🆔 Bot ID', value: client.user.id, inline: true },
                        { name: '📊 Servers', value: client.guilds.cache.size.toString(), inline: true },
                        { name: '👥 Users', value: client.users.cache.size.toString(), inline: true },
                        { name: '💓 Ping', value: `${Math.round(client.ws.ping)}ms`, inline: true },
                        { name: '⏰ Uptime', value: `<t:${Math.floor((Date.now() - client.uptime) / 1000)}:R>`, inline: true },
                        { name: '📚 Discord.js', value: 'v14.14.1', inline: true },
                        { name: '🟢 Node.js', value: process.version, inline: true },
                        { name: '💾 Memory', value: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`, inline: true }
                    ])
                    .setColor(0x0099FF)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'membercount': {
                const guild = interaction.guild;
                const totalMembers = guild.memberCount;
                const onlineMembers = guild.members.cache.filter(member => member.presence?.status !== 'offline').size;
                const bots = guild.members.cache.filter(member => member.user.bot).size;
                const humans = totalMembers - bots;
                
                const embed = new EmbedBuilder()
                    .setTitle(`📊 ${guild.name} Member Statistics`)
                    .addFields([
                        { name: '👥 Total Members', value: totalMembers.toString(), inline: true },
                        { name: '🟢 Online', value: onlineMembers.toString(), inline: true },
                        { name: '👤 Humans', value: humans.toString(), inline: true },
                        { name: '🤖 Bots', value: bots.toString(), inline: true }
                    ])
                    .setColor(0x00FF00)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            // === MODERATION COMMAND HANDLERS ===

            case 'kick': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const member = interaction.guild.members.cache.get(user.id);

                if (!member) {
                    await interaction.reply({
                        content: '❌ User is not in this server!',
                        ephemeral: true
                    });
                    return;
                }

                if (!member.kickable) {
                    await interaction.reply({
                        content: '❌ I cannot kick this user! They may have higher permissions than me.',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await member.kick(reason);
                    
                    const embed = new EmbedBuilder()
                        .setTitle('👢 User Kicked')
                        .addFields([
                            { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0xFF6B00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`${user.tag} was kicked by ${interaction.user.tag} for: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to kick user!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'ban': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const deleteDays = interaction.options.getInteger('delete_days') || 0;
                
                try {
                    await interaction.guild.members.ban(user.id, {
                        deleteMessageDays: deleteDays,
                        reason: reason
                    });
                    
                    const embed = new EmbedBuilder()
                        .setTitle('🔨 User Banned')
                        .addFields([
                            { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '📝 Reason', value: reason, inline: false },
                            { name: '🗑️ Messages Deleted', value: `${deleteDays} days`, inline: true }
                        ])
                        .setColor(0xFF0000)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`${user.tag} was banned by ${interaction.user.tag} for: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to ban user! They may already be banned or have higher permissions.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'unban': {
                const userId = interaction.options.getString('user_id');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                
                try {
                    await interaction.guild.members.unban(userId, reason);
                    
                    const embed = new EmbedBuilder()
                        .setTitle('✅ User Unbanned')
                        .addFields([
                            { name: '👤 User ID', value: userId, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0x00FF00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`User ${userId} was unbanned by ${interaction.user.tag} for: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to unban user! They may not be banned or the ID is invalid.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'timeout': {
                const user = interaction.options.getUser('user');
                const duration = interaction.options.getInteger('duration');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const member = interaction.guild.members.cache.get(user.id);

                if (!member) {
                    await interaction.reply({
                        content: '❌ User is not in this server!',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await member.timeout(duration * 60 * 1000, reason);
                    
                    const embed = new EmbedBuilder()
                        .setTitle('⏰ User Timed Out')
                        .addFields([
                            { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '⏱️ Duration', value: `${duration} minutes`, inline: true },
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0xFFA500)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`${user.tag} was timed out for ${duration} minutes by ${interaction.user.tag}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to timeout user! They may have higher permissions than me.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'untimeout': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const member = interaction.guild.members.cache.get(user.id);

                if (!member) {
                    await interaction.reply({
                        content: '❌ User is not in this server!',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await member.timeout(null, reason);
                    
                    const embed = new EmbedBuilder()
                        .setTitle('✅ Timeout Removed')
                        .addFields([
                            { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0x00FF00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`Timeout removed from ${user.tag} by ${interaction.user.tag}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to remove timeout!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'lock': {
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const channel = interaction.channel;
                
                try {
                    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                        SendMessages: false
                    });
                    
                    const embed = new EmbedBuilder()
                        .setTitle('🔒 Channel Locked')
                        .setDescription(`This channel has been locked by ${interaction.user}`)
                        .addFields([
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0xFF6B00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`Channel ${channel.name} locked by ${interaction.user.tag}: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to lock channel! Make sure I have the "Manage Channels" permission.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'unlock': {
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const channel = interaction.channel;
                
                try {
                    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                        SendMessages: null
                    });
                    
                    const embed = new EmbedBuilder()
                        .setTitle('🔓 Channel Unlocked')
                        .setDescription(`This channel has been unlocked by ${interaction.user}`)
                        .addFields([
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(0x00FF00)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`Channel ${channel.name} unlocked by ${interaction.user.tag}: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to unlock channel! Make sure I have the "Manage Channels" permission.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'slowmode': {
                const seconds = interaction.options.getInteger('seconds');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const channel = interaction.channel;
                
                try {
                    await channel.setRateLimitPerUser(seconds, reason);
                    
                    const embed = new EmbedBuilder()
                        .setTitle('🐌 Slowmode Updated')
                        .addFields([
                            { name: '⏱️ Duration', value: seconds === 0 ? 'Disabled' : `${seconds} seconds`, inline: true },
                            { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                            { name: '📝 Reason', value: reason, inline: false }
                        ])
                        .setColor(seconds === 0 ? 0x00FF00 : 0xFFA500)
                        .setTimestamp();

                    await interaction.reply({ embeds: [embed] });
                    console.log(`Slowmode set to ${seconds} seconds in ${channel.name} by ${interaction.user.tag}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to set slowmode! Make sure I have the "Manage Channels" permission.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'massban': {
                const userIds = interaction.options.getString('user_ids').split(',').map(id => id.trim());
                const reason = interaction.options.getString('reason') || 'Mass ban';
                
                await interaction.deferReply({ ephemeral: true });
                
                let successful = 0;
                let failed = 0;
                
                for (const userId of userIds) {
                    try {
                        await interaction.guild.members.ban(userId, { reason });
                        successful++;
                    } catch (error) {
                        failed++;
                    }
                }
                
                await interaction.editReply({
                    content: `✅ Mass ban complete!\n**Successful:** ${successful}\n**Failed:** ${failed}`
                });
                
                console.log(`Mass ban by ${interaction.user.tag}: ${successful} successful, ${failed} failed`);
                break;
            }

            case 'warn': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason');
                const guildId = interaction.guild.id;
                
                if (!userWarnings.has(guildId)) {
                    userWarnings.set(guildId, new Map());
                }
                
                const guildWarnings = userWarnings.get(guildId);
                if (!guildWarnings.has(user.id)) {
                    guildWarnings.set(user.id, []);
                }
                
                const userWarns = guildWarnings.get(user.id);
                userWarns.push({
                    reason,
                    moderator: interaction.user.tag,
                    timestamp: Date.now()
                });
                
                const embed = new EmbedBuilder()
                    .setTitle('⚠️ User Warned')
                    .addFields([
                        { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
                        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
                        { name: '📝 Reason', value: reason, inline: false },
                        { name: '📊 Total Warnings', value: userWarns.length.toString(), inline: true }
                    ])
                    .setColor(0xFFFF00)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                console.log(`${user.tag} warned by ${interaction.user.tag}: ${reason}`);
                break;
            }

            case 'warnings': {
                const user = interaction.options.getUser('user');
                const guildId = interaction.guild.id;
                const guildWarnings = userWarnings.get(guildId);
                const userWarns = guildWarnings?.get(user.id) || [];
                
                if (userWarns.length === 0) {
                    await interaction.reply({
                        content: `✅ ${user.tag} has no warnings!`,
                        ephemeral: true
                    });
                    return;
                }
                
                const embed = new EmbedBuilder()
                    .setTitle(`⚠️ Warnings for ${user.tag}`)
                    .setDescription(`Total warnings: **${userWarns.length}**`)
                    .setColor(0xFFFF00)
                    .setTimestamp();
                
                userWarns.slice(-5).forEach((warn, index) => {
                    embed.addFields([{
                        name: `Warning ${userWarns.length - 4 + index}`,
                        value: `**Reason:** ${warn.reason}\n**Moderator:** ${warn.moderator}\n**Date:** <t:${Math.floor(warn.timestamp / 1000)}:F>`,
                        inline: false
                    }]);
                });
                
                if (userWarns.length > 5) {
                    embed.setFooter({ text: `Showing last 5 of ${userWarns.length} warnings` });
                }

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'clearwarnings': {
                const user = interaction.options.getUser('user');
                const guildId = interaction.guild.id;
                const guildWarnings = userWarnings.get(guildId);
                
                if (guildWarnings?.has(user.id)) {
                    guildWarnings.delete(user.id);
                    await interaction.reply({
                        content: `✅ All warnings cleared for ${user.tag}!`
                    });
                    console.log(`Warnings cleared for ${user.tag} by ${interaction.user.tag}`);
                } else {
                    await interaction.reply({
                        content: `❌ ${user.tag} has no warnings to clear!`,
                        ephemeral: true
                    });
                }
                break;
            }

            // === TROLLING/SPAMMING COMMAND HANDLERS (OWNER ONLY) ===

            case 'spam': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const message = interaction.options.getString('message');
                const count = interaction.options.getInteger('count');
                const channel = interaction.options.getChannel('channel') || interaction.channel;

                await interaction.reply({
                    content: `🎯 Spamming "${message}" ${count} times in ${channel}...`,
                    ephemeral: true
                });

                for (let i = 0; i < count; i++) {
                    await channel.send(message);
                    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay
                }

                console.log(`Spam command used by owner ${interaction.user.tag}: ${count}x "${message}"`);
                break;
            }

            case 'asciispam': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const text = interaction.options.getString('text');
                const count = interaction.options.getInteger('count') || 3;

                // Simple ASCII art function
                const createASCII = (str) => {
                    return str.split('').map(char => {
                        const ascii = char.charCodeAt(0);
                        return `\`${char}\` (${ascii})`;
                    }).join(' ');
                };

                const asciiText = createASCII(text.substring(0, 10)); // Limit to 10 chars

                await interaction.reply({
                    content: `🎨 Sending ASCII spam for "${text}" ${count} times...`,
                    ephemeral: true
                });

                for (let i = 0; i < count; i++) {
                    await interaction.channel.send(`**ASCII SPAM ${i+1}:**\n${asciiText}`);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                console.log(`ASCII spam used by owner ${interaction.user.tag}: "${text}"`);
                break;
            }

            case 'pingspam': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const user = interaction.options.getUser('user');
                const count = interaction.options.getInteger('count');
                const customMessage = interaction.options.getString('message') || 'Hey!';

                await interaction.reply({
                    content: `🎯 Ping spamming ${user.tag} ${count} times...`,
                    ephemeral: true
                });

                for (let i = 0; i < count; i++) {
                    await interaction.channel.send(`${user} ${customMessage} (${i+1}/${count})`);
                    await new Promise(resolve => setTimeout(resolve, 800));
                }

                console.log(`Ping spam used by owner ${interaction.user.tag}: ${count}x ${user.tag}`);
                break;
            }

            case 'capsspam': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const message = interaction.options.getString('message');
                const count = interaction.options.getInteger('count');

                // Function to randomize capitalization
                const randomCaps = (str) => {
                    return str.split('').map(char => 
                        Math.random() > 0.5 ? char.toUpperCase() : char.toLowerCase()
                    ).join('');
                };

                await interaction.reply({
                    content: `🎲 Sending ${count} random caps variations...`,
                    ephemeral: true
                });

                for (let i = 0; i < count; i++) {
                    const randomizedMessage = randomCaps(message);
                    await interaction.channel.send(randomizedMessage);
                    await new Promise(resolve => setTimeout(resolve, 700));
                }

                console.log(`Caps spam used by owner ${interaction.user.tag}: ${count}x "${message}"`);
                break;
            }

            case 'emojispam': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const emoji = interaction.options.getString('emoji');
                const amount = interaction.options.getInteger('amount');
                const messages = interaction.options.getInteger('messages') || 3;

                const randomEmojis = ['😂', '🎉', '🔥', '💯', '⚡', '🎯', '🚀', '💥', '🌟', '🎊'];
                
                let finalEmoji = emoji;
                if (emoji.toLowerCase() === 'random') {
                    finalEmoji = randomEmojis[Math.floor(Math.random() * randomEmojis.length)];
                }

                await interaction.reply({
                    content: `🎭 Sending ${messages} emoji spam messages with ${amount} ${finalEmoji} each...`,
                    ephemeral: true
                });

                for (let i = 0; i < messages; i++) {
                    const spamMessage = finalEmoji.repeat(amount);
                    await interaction.channel.send(spamMessage);
                    await new Promise(resolve => setTimeout(resolve, 600));
                }

                console.log(`Emoji spam used by owner ${interaction.user.tag}: ${amount}x ${finalEmoji}`);
                break;
            }

            case 'everyoneping': {
                // Check if user is the bot owner
                if (interaction.user.id !== BOT_OWNER_ID) {
                    await interaction.reply({
                        content: '❌ Only the bot owner can use this command!',
                        ephemeral: true
                    });
                    return;
                }

                const message = interaction.options.getString('message');

                await interaction.reply({
                    content: '⚠️ Sending @everyone ping... USE RESPONSIBLY!',
                    ephemeral: true
                });

                await interaction.channel.send(`@everyone ${message}`);
                console.log(`Everyone ping used by owner ${interaction.user.tag}: "${message}"`);
                break;
            }

            default:
                await interaction.reply({
                    content: '❌ Unknown command!',
                    ephemeral: true
                });
                break;
        }
    } catch (error) {
        console.error(`Error handling command ${commandName}:`, error);
        
        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: '❌ An error occurred while executing this command!',
                    ephemeral: true
                });
            } else {
                await interaction.reply({
                    content: '❌ An error occurred while executing this command!',
                    ephemeral: true
                });
            }
        } catch (followUpError) {
            console.error('Could not send error message:', followUpError);
        }
    }
});

// Handle regular messages for status display
client.on('messageCreate', async message => {
    // Ignore bot messages and system messages
    if (message.author.bot || message.system) return;
    
    try {
        const userId = message.author.id;
        const guildId = message.guild?.id || 'dm';
        
        const guildStatuses = serverStatuses.get(guildId);
        const userStatus = guildStatuses?.get(userId);
        
        if (userStatus) {
            await message.reply({
                content: `💬 **${message.author.displayName}'s Status:** ${userStatus}`,
                allowedMentions: { repliedUser: false }
            });
        }
    } catch (error) {
        console.error('Error displaying status:', error);
        // Don't reply with error for status display to avoid spam
    }
});

// Error handling
client.on('error', error => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
    console.error('Uncaught exception:', error);
    process.exit(1);
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN).catch(error => {
    console.error('❌ Failed to login to Discord:', error);
    if (error.code === 'TokenInvalid') {
        console.error('🔑 Invalid bot token! Please check your DISCORD_TOKEN in the .env file.');
    }
    process.exit(1);
});
