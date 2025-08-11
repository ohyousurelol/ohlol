// DISCORD BOT - COMPLETE CODE WITH TROLLING COMMANDS
// =====================================================
// Copy this entire code into a new file called bot.js
// Don't forget to also create your .env file with your bot credentials!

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
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

// Define slash commands (43 total commands including new trolling commands)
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

    // Random number generator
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

    // Server info command
    new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Display information about this server'),

    // User info command
    new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('Display information about a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to get info about')
                .setRequired(false)
        ),

    // Avatar command
    new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Get someone\'s avatar')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user whose avatar to display')
                .setRequired(false)
        ),

    // Create invite
    new SlashCommandBuilder()
        .setName('createinvite')
        .setDescription('Create an invite link for this server')
        .addIntegerOption(option =>
            option.setName('max_uses')
                .setDescription('Maximum number of uses (0 for unlimited)')
                .setRequired(false)
        )
        .addIntegerOption(option =>
            option.setName('max_age')
                .setDescription('Expiration time in seconds (0 for permanent)')
                .setRequired(false)
        ),

    // Member count
    new SlashCommandBuilder()
        .setName('membercount')
        .setDescription('Get the current member count'),

    // Ping command
    new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency and API response time'),

    // Poll command
    new SlashCommandBuilder()
        .setName('poll')
        .setDescription('Create a poll with reactions')
        .addStringOption(option =>
            option.setName('question')
                .setDescription('The poll question')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('options')
                .setDescription('Poll options separated by commas (max 10)')
                .setRequired(true)
        ),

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
            option.setName('delete_messages')
                .setDescription('Delete message history (days)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(7)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    // Unban command
    new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a user by ID')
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

    // Timeout command (Discord's built-in timeout system)
    new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout a user (prevent them from sending messages)')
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

    // Purge messages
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
        .setDescription('Convert text to mOcKiNg SpOnGeBoB format')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to mock')
                .setRequired(true)
        ),

    // Text to binary
    new SlashCommandBuilder()
        .setName('tobinary')
        .setDescription('Convert text to binary')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to convert to binary')
                .setRequired(true)
        ),

    // Binary to text
    new SlashCommandBuilder()
        .setName('frombinary')
        .setDescription('Convert binary to text')
        .addStringOption(option =>
            option.setName('binary')
                .setDescription('Binary to convert to text (space-separated)')
                .setRequired(true)
        ),

    // Base64 encode
    new SlashCommandBuilder()
        .setName('tobase64')
        .setDescription('Encode text to Base64')
        .addStringOption(option =>
            option.setName('text')
                .setDescription('Text to encode')
                .setRequired(true)
        ),

    // Base64 decode
    new SlashCommandBuilder()
        .setName('frombase64')
        .setDescription('Decode Base64 to text')
        .addStringOption(option =>
            option.setName('base64')
                .setDescription('Base64 string to decode')
                .setRequired(true)
        ),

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
                    content: `📢 **Echo:** ${message}`,
                    ephemeral: isPrivate
                });
                break;
            }

            case 'reverse': {
                const text = interaction.options.getString('text');
                const reversed = text.split('').reverse().join('');
                
                await interaction.reply({
                    content: `🔄 **Reversed:** ${reversed}`
                });
                break;
            }

            case 'random': {
                const min = interaction.options.getInteger('min') || 1;
                const max = interaction.options.getInteger('max') || 100;
                
                if (min >= max) {
                    await interaction.reply({
                        content: '❌ Minimum must be less than maximum!',
                        ephemeral: true
                    });
                    return;
                }
                
                const randomNum = Math.floor(Math.random() * (max - min + 1)) + min;
                
                await interaction.reply({
                    content: `🎲 **Random number between ${min} and ${max}:** ${randomNum}`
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
                    .setTitle(`📊 Server Information: ${guild.name}`)
                    .addFields(
                        { name: '👥 Members', value: `${guild.memberCount}`, inline: true },
                        { name: '📅 Created', value: `<t:${Math.floor(guild.createdAt.getTime() / 1000)}:R>`, inline: true },
                        { name: '👑 Owner', value: `<@${guild.ownerId}>`, inline: true },
                        { name: '🏷️ Server ID', value: guild.id, inline: true },
                        { name: '💬 Channels', value: `${guild.channels.cache.size}`, inline: true },
                        { name: '🎭 Roles', value: `${guild.roles.cache.size}`, inline: true }
                    )
                    .setColor(0x0099FF)
                    .setThumbnail(guild.iconURL({ dynamic: true }))
                    .setFooter({ text: `Requested by ${interaction.user.tag}` })
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'userinfo': {
                const user = interaction.options.getUser('user') || interaction.user;
                const member = interaction.guild?.members.cache.get(user.id);

                const embed = new EmbedBuilder()
                    .setTitle(`👤 User Information: ${user.tag}`)
                    .addFields(
                        { name: '🏷️ User ID', value: user.id, inline: true },
                        { name: '📅 Account Created', value: `<t:${Math.floor(user.createdAt.getTime() / 1000)}:R>`, inline: true }
                    )
                    .setColor(0x0099FF)
                    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                    .setTimestamp();

                if (member) {
                    embed.addFields(
                        { name: '📥 Joined Server', value: `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>`, inline: true },
                        { name: '🎭 Roles', value: member.roles.cache.filter(role => role.id !== interaction.guild.id).map(role => `<@&${role.id}>`).join(', ') || 'None', inline: false }
                    );
                }

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'avatar': {
                const user = interaction.options.getUser('user') || interaction.user;
                
                const embed = new EmbedBuilder()
                    .setTitle(`🖼️ Avatar for ${user.tag}`)
                    .setImage(user.displayAvatarURL({ dynamic: true, size: 512 }))
                    .setColor(0x0099FF)
                    .setTimestamp();

                await interaction.reply({ embeds: [embed] });
                break;
            }

            case 'createinvite': {
                if (!interaction.guild) {
                    await interaction.reply({
                        content: '❌ This command can only be used in a server!',
                        ephemeral: true
                    });
                    return;
                }

                const maxUses = interaction.options.getInteger('max_uses') || 0;
                const maxAge = interaction.options.getInteger('max_age') || 0;

                try {
                    const invite = await interaction.channel.createInvite({
                        maxAge: maxAge,
                        maxUses: maxUses,
                        unique: true
                    });

                    await interaction.reply({
                        content: `🔗 **Invite created:** ${invite.url}\n📊 **Max uses:** ${maxUses || 'Unlimited'}\n⏰ **Expires:** ${maxAge ? `<t:${Math.floor((Date.now() + maxAge * 1000) / 1000)}:R>` : 'Never'}`,
                        ephemeral: true
                    });
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to create invite. I might not have the required permissions.',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'membercount': {
                if (!interaction.guild) {
                    await interaction.reply({
                        content: '❌ This command can only be used in a server!',
                        ephemeral: true
                    });
                    return;
                }

                await interaction.reply({
                    content: `👥 **${interaction.guild.name}** has **${interaction.guild.memberCount}** members!`
                });
                break;
            }

            case 'ping': {
                const sent = await interaction.reply({ 
                    content: '🏓 Pinging...', 
                    fetchReply: true 
                });
                
                const timeDiff = sent.createdTimestamp - interaction.createdTimestamp;
                
                await interaction.editReply({
                    content: `🏓 **Pong!**\n📶 **Bot Latency:** ${timeDiff}ms\n💓 **API Latency:** ${Math.round(client.ws.ping)}ms`
                });
                break;
            }

            case 'poll': {
                const question = interaction.options.getString('question');
                const optionsString = interaction.options.getString('options');
                const options = optionsString.split(',').map(opt => opt.trim()).filter(opt => opt.length > 0);

                if (options.length < 2) {
                    await interaction.reply({
                        content: '❌ You need at least 2 poll options!',
                        ephemeral: true
                    });
                    return;
                }

                if (options.length > 10) {
                    await interaction.reply({
                        content: '❌ Maximum 10 poll options allowed!',
                        ephemeral: true
                    });
                    return;
                }

                const embed = new EmbedBuilder()
                    .setTitle(`📊 ${question}`)
                    .setDescription(options.map((opt, index) => `${index + 1}️⃣ ${opt}`).join('\n'))
                    .setColor(0x0099FF)
                    .setFooter({ text: `Poll by ${interaction.user.tag}` })
                    .setTimestamp();

                const message = await interaction.reply({ embeds: [embed], fetchReply: true });

                const reactions = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
                
                for (let i = 0; i < Math.min(options.length, 10); i++) {
                    await message.react(reactions[i]);
                }
                break;
            }

            // === MODERATION COMMAND HANDLERS ===

            case 'kick': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const member = interaction.guild.members.cache.get(user.id);

                if (!member) {
                    await interaction.reply({
                        content: '❌ User not found in this server!',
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
                    await interaction.reply({
                        content: `✅ **${user.tag}** has been kicked!\n📝 **Reason:** ${reason}`
                    });
                    console.log(`${user.tag} was kicked by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to kick the user!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'ban': {
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                const deleteMessages = interaction.options.getInteger('delete_messages') || 0;
                const member = interaction.guild.members.cache.get(user.id);

                if (member && !member.bannable) {
                    await interaction.reply({
                        content: '❌ I cannot ban this user! They may have higher permissions than me.',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await interaction.guild.bans.create(user.id, { 
                        reason: reason,
                        deleteMessageDays: deleteMessages
                    });
                    await interaction.reply({
                        content: `✅ **${user.tag}** has been banned!\n📝 **Reason:** ${reason}\n🗑️ **Messages deleted:** ${deleteMessages} days`
                    });
                    console.log(`${user.tag} was banned by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to ban the user!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'unban': {
                const userId = interaction.options.getString('user_id');
                const reason = interaction.options.getString('reason') || 'No reason provided';

                try {
                    await interaction.guild.bans.remove(userId, reason);
                    await interaction.reply({
                        content: `✅ User with ID **${userId}** has been unbanned!\n📝 **Reason:** ${reason}`
                    });
                    console.log(`User ${userId} was unbanned by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to unban the user! Make sure the user ID is correct and the user is actually banned.',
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
                        content: '❌ User not found in this server!',
                        ephemeral: true
                    });
                    return;
                }

                if (!member.moderatable) {
                    await interaction.reply({
                        content: '❌ I cannot timeout this user! They may have higher permissions than me.',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await member.timeout(duration * 60 * 1000, reason); // Convert minutes to milliseconds
                    await interaction.reply({
                        content: `✅ **${user.tag}** has been timed out for **${duration} minutes**!\n📝 **Reason:** ${reason}`
                    });
                    console.log(`${user.tag} was timed out by ${interaction.user.tag} for ${duration} minutes. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to timeout the user!',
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
                        content: '❌ User not found in this server!',
                        ephemeral: true
                    });
                    return;
                }

                if (!member.isCommunicationDisabled()) {
                    await interaction.reply({
                        content: '❌ This user is not currently timed out!',
                        ephemeral: true
                    });
                    return;
                }

                try {
                    await member.timeout(null, reason);
                    await interaction.reply({
                        content: `✅ **${user.tag}**'s timeout has been removed!\n📝 **Reason:** ${reason}`
                    });
                    console.log(`${user.tag}'s timeout was removed by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to remove timeout!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'purge': {
                const amount = interaction.options.getInteger('amount');
                
                await interaction.deferReply({ ephemeral: true });
                
                try {
                    const messages = await interaction.channel.messages.fetch({ limit: amount });
                    await interaction.channel.bulkDelete(messages, true);
                    
                    await interaction.editReply({
                        content: `✅ Successfully deleted **${amount}** messages!`
                    });
                    console.log(`${amount} messages purged in ${interaction.channel.name} by ${interaction.user.tag}`);
                } catch (error) {
                    await interaction.editReply({
                        content: '❌ Failed to purge messages! Messages might be older than 14 days or I lack permissions.'
                    });
                }
                break;
            }

            case 'nuke': {
                await interaction.deferReply({ ephemeral: true });
                
                try {
                    const channelName = interaction.channel.name;
                    const channelPosition = interaction.channel.position;
                    const channelParent = interaction.channel.parent;
                    const channelTopic = interaction.channel.topic;
                    const channelNSFW = interaction.channel.nsfw;
                    const channelType = interaction.channel.type;
                    const channelPermissions = interaction.channel.permissionOverwrites.cache;

                    // Delete the current channel
                    await interaction.channel.delete('Channel nuked');

                    // Create a new channel with the same properties
                    const newChannel = await interaction.guild.channels.create({
                        name: channelName,
                        type: channelType,
                        topic: channelTopic,
                        nsfw: channelNSFW,
                        position: channelPosition,
                        parent: channelParent,
                        permissionOverwrites: Array.from(channelPermissions.values())
                    });

                    await newChannel.send(`💥 **Channel has been nuked by ${interaction.user.tag}!**\n🔥 All previous messages have been deleted.`);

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

            case 'lock': {
                const reason = interaction.options.getString('reason') || 'No reason provided';
                
                try {
                    await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                        SendMessages: false
                    });

                    await interaction.reply({
                        content: `🔒 **Channel locked!**\n📝 **Reason:** ${reason}\n👤 **Locked by:** ${interaction.user.tag}`
                    });
                    console.log(`Channel #${interaction.channel.name} locked by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to lock the channel!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'unlock': {
                const reason = interaction.options.getString('reason') || 'No reason provided';
                
                try {
                    await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
                        SendMessages: null
                    });

                    await interaction.reply({
                        content: `🔓 **Channel unlocked!**\n📝 **Reason:** ${reason}\n👤 **Unlocked by:** ${interaction.user.tag}`
                    });
                    console.log(`Channel #${interaction.channel.name} unlocked by ${interaction.user.tag}. Reason: ${reason}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to unlock the channel!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'slowmode': {
                const seconds = interaction.options.getInteger('seconds');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                
                try {
                    await interaction.channel.setRateLimitPerUser(seconds, reason);

                    if (seconds === 0) {
                        await interaction.reply({
                            content: `✅ **Slowmode disabled!**\n👤 **By:** ${interaction.user.tag}`
                        });
                    } else {
                        await interaction.reply({
                            content: `🐌 **Slowmode set to ${seconds} seconds!**\n📝 **Reason:** ${reason}\n👤 **Set by:** ${interaction.user.tag}`
                        });
                    }
                    console.log(`Slowmode set to ${seconds}s in #${interaction.channel.name} by ${interaction.user.tag}`);
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Failed to set slowmode!',
                        ephemeral: true
                    });
                }
                break;
            }

            case 'massban': {
                const userIds = interaction.options.getString('user_ids').split(',').map(id => id.trim());
                const reason = interaction.options.getString('reason') || 'Mass ban';
                
                await interaction.deferReply({ ephemeral: true });
                
                let successCount = 0;
                let failCount = 0;
                
                for (const userId of userIds) {
                    try {
                        await interaction.guild.bans.create(userId, { reason: reason });
                        successCount++;
                        await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limit prevention
                    } catch (error) {
                        failCount++;
                    }
                }
                
                await interaction.editReply({
                    content: `📊 **Mass ban completed!**\n✅ **Successful:** ${successCount}\n❌ **Failed:** ${failCount}\n📝 **Reason:** ${reason}`
                });
                console.log(`Mass ban by ${interaction.user.tag}: ${successCount} successful, ${failCount} failed`);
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
                    reason: reason,
                    moderator: interaction.user.tag,
                    date: new Date().toISOString()
                });
                
                await interaction.reply({
                    content: `⚠️ **${user.tag}** has been warned!\n📝 **Reason:** ${reason}\n📊 **Total warnings:** ${userWarns.length}`
                });
                console.log(`${user.tag} warned by ${interaction.user.tag}. Reason: ${reason}`);
                break;
            }

            case 'warnings': {
                const user = interaction.options.getUser('user');
                const guildId = interaction.guild.id;
                const guildWarnings = userWarnings.get(guildId);
                const userWarns = guildWarnings?.get(user.id) || [];
                
                if (userWarns.length === 0) {
                    await interaction.reply({
                        content: `✅ **${user.tag}** has no warnings!`,
                        ephemeral: true
                    });
                    return;
                }
                
                const embed = new EmbedBuilder()
                    .setTitle(`⚠️ Warnings for ${user.tag}`)
                    .setThumbnail(user.displayAvatarURL())
                    .setColor(0xFF6600)
                    .setTimestamp();
                
                const displayWarns = userWarns.slice(-5); // Show last 5 warnings
                displayWarns.forEach((warn, index) => {
                    embed.addFields({
                        name: `Warning ${userWarns.length - displayWarns.length + index + 1}`,
                        value: `**Reason:** ${warn.reason}\n**Moderator:** ${warn.moderator}\n**Date:** <t:${Math.floor(new Date(warn.date).getTime() / 1000)}:R>`,
                        inline: false
                    });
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

            case 'tobinary': {
                const text = interaction.options.getString('text');
                const binary = textToBinary(text);
                
                if (binary.length > 1900) {
                    await interaction.reply({
                        content: '❌ Text too long! Binary result would exceed Discord\'s message limit.',
                        ephemeral: true
                    });
                    return;
                }
                
                await interaction.reply({
                    content: `🔢 **Binary:** \`${binary}\``
                });
                break;
            }

            case 'frombinary': {
                const binary = interaction.options.getString('binary');
                const text = binaryToText(binary);
                
                if (text === null) {
                    await interaction.reply({
                        content: '❌ Invalid binary format! Make sure to use space-separated 8-bit binary numbers.',
                        ephemeral: true
                    });
                    return;
                }
                
                await interaction.reply({
                    content: `📝 **Text:** ${text}`
                });
                break;
            }

            case 'tobase64': {
                const text = interaction.options.getString('text');
                const base64 = Buffer.from(text, 'utf-8').toString('base64');
                
                await interaction.reply({
                    content: `🔐 **Base64:** \`${base64}\``
                });
                break;
            }

            case 'frombase64': {
                const base64 = interaction.options.getString('base64');
                
                try {
                    const text = Buffer.from(base64, 'base64').toString('utf-8');
                    await interaction.reply({
                        content: `📝 **Decoded:** ${text}`
                    });
                } catch (error) {
                    await interaction.reply({
                        content: '❌ Invalid Base64 format!',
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