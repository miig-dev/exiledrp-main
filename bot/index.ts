/**
 * Bot Discord ExiledRP
 * Fonctionnalités :
 * - Synchronisation des rôles avec le site
 * - Logs des actions
 * - Commandes de gestion
 */

import {
  ActivityType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  GuildMember,
  PartialGuildMember,
  REST,
  Routes,
  SlashCommandBuilder,
  TextChannel,
} from "discord.js";

// Configuration
const TOKEN = process.env.DISCORD_BOT_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;
const LOG_CHANNEL_ID = process.env.DISCORD_LOG_CHANNEL_ID;

if (!TOKEN) {
  console.error("❌ DISCORD_BOT_TOKEN non défini dans .env");
  process.exit(1);
}

if (!GUILD_ID) {
  console.error("❌ DISCORD_GUILD_ID non défini dans .env");
  process.exit(1);
}

// Créer le client Discord
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// Commandes slash
const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Vérifie si le bot est en ligne"),

  new SlashCommandBuilder()
    .setName("roles")
    .setDescription("Affiche les rôles du serveur"),

  new SlashCommandBuilder()
    .setName("info")
    .setDescription("Affiche les informations du serveur"),

  new SlashCommandBuilder()
    .setName("membre")
    .setDescription("Affiche les informations d'un membre")
    .addUserOption((option) =>
      option
        .setName("utilisateur")
        .setDescription("L'utilisateur à vérifier")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("sync")
    .setDescription("Force la synchronisation des rôles avec le site"),
];

// Enregistrer les commandes
const registerCommands = async () => {
  if (!TOKEN) return;

  const rest = new REST({ version: "10" }).setToken(TOKEN);

  try {
    console.log("📝 Enregistrement des commandes slash...");

    await rest.put(Routes.applicationGuildCommands(client.user!.id, GUILD_ID!), {
      body: commands.map((cmd) => cmd.toJSON()),
    });

    console.log("✅ Commandes slash enregistrées !");
  } catch (error) {
    console.error("❌ Erreur lors de l'enregistrement des commandes:", error);
  }
};

// Envoyer un log dans le canal de logs
const sendLog = async (embed: EmbedBuilder) => {
  if (!LOG_CHANNEL_ID) return;

  try {
    const channel = client.channels.cache.get(LOG_CHANNEL_ID) as TextChannel;
    if (channel) {
      await channel.send({ embeds: [embed] });
    }
  } catch (error) {
    console.error("Erreur envoi log Discord:", error);
  }
};

// Event: Bot prêt
client.once(Events.ClientReady, async (readyClient) => {
  console.log(`✅ Bot connecté en tant que ${readyClient.user.tag}`);

  // Définir le statut
  readyClient.user.setActivity("ExiledRP", { type: ActivityType.Watching });

  // Enregistrer les commandes
  await registerCommands();

  // Log de démarrage
  const embed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle("🤖 Bot ExiledRP démarré")
    .setDescription(`Connecté en tant que **${readyClient.user.tag}**`)
    .addFields(
      { name: "Serveurs", value: `${readyClient.guilds.cache.size}`, inline: true },
      { name: "Utilisateurs", value: `${readyClient.users.cache.size}`, inline: true }
    )
    .setTimestamp();

  await sendLog(embed);
});

// Event: Nouveau membre
client.on(Events.GuildMemberAdd, async (member: GuildMember) => {
  console.log(`👋 Nouveau membre: ${member.user.tag}`);

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle("👋 Nouveau membre")
    .setDescription(`**${member.user.tag}** a rejoint le serveur`)
    .setThumbnail(member.user.displayAvatarURL())
    .addFields(
      { name: "ID", value: member.id, inline: true },
      { name: "Compte créé", value: member.user.createdAt.toLocaleDateString("fr-FR"), inline: true }
    )
    .setTimestamp();

  await sendLog(embed);
});

// Event: Membre quitte
client.on(Events.GuildMemberRemove, async (member: GuildMember | PartialGuildMember) => {
  console.log(`👋 Membre parti: ${member.user?.tag}`);

  const embed = new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle("👋 Membre parti")
    .setDescription(`**${member.user?.tag}** a quitté le serveur`)
    .setThumbnail(member.user?.displayAvatarURL() ?? "")
    .setTimestamp();

  await sendLog(embed);
});

// Event: Changement de rôles
client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  const oldRoles = oldMember.roles.cache;
  const newRoles = newMember.roles.cache;

  // Rôles ajoutés
  const addedRoles = newRoles.filter((role) => !oldRoles.has(role.id));
  // Rôles retirés
  const removedRoles = oldRoles.filter((role) => !newRoles.has(role.id));

  if (addedRoles.size > 0 || removedRoles.size > 0) {
    console.log(`🔄 Changement de rôles pour ${newMember.user.tag}`);

    const embed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle("🔄 Changement de rôles")
      .setDescription(`Rôles modifiés pour **${newMember.user.tag}**`)
      .setThumbnail(newMember.user.displayAvatarURL())
      .setTimestamp();

    if (addedRoles.size > 0) {
      embed.addFields({
        name: "✅ Rôles ajoutés",
        value: addedRoles.map((r) => r.name).join(", "),
        inline: false,
      });
    }

    if (removedRoles.size > 0) {
      embed.addFields({
        name: "❌ Rôles retirés",
        value: removedRoles.map((r) => r.name).join(", "),
        inline: false,
      });
    }

    await sendLog(embed);
  }
});

// Event: Commandes slash
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName } = interaction;

  try {
    switch (commandName) {
      case "ping": {
        const latency = Date.now() - interaction.createdTimestamp;
        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x2ecc71)
              .setTitle("🏓 Pong!")
              .addFields(
                { name: "Latence", value: `${latency}ms`, inline: true },
                { name: "API", value: `${Math.round(client.ws.ping)}ms`, inline: true }
              ),
          ],
        });
        break;
      }

      case "roles": {
        const guild = interaction.guild;
        if (!guild) {
          await interaction.reply({ content: "❌ Commande disponible uniquement sur un serveur", ephemeral: true });
          return;
        }

        const roles = guild.roles.cache
          .filter((r) => r.name !== "@everyone")
          .sort((a, b) => b.position - a.position)
          .map((r) => `${r.name} (${r.members.size} membres)`)
          .slice(0, 25);

        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x3498db)
              .setTitle("📋 Rôles du serveur")
              .setDescription(roles.join("\n") || "Aucun rôle"),
          ],
        });
        break;
      }

      case "info": {
        const guild = interaction.guild;
        if (!guild) {
          await interaction.reply({ content: "❌ Commande disponible uniquement sur un serveur", ephemeral: true });
          return;
        }

        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x9b59b6)
              .setTitle(`📊 ${guild.name}`)
              .setThumbnail(guild.iconURL() ?? "")
              .addFields(
                { name: "Membres", value: `${guild.memberCount}`, inline: true },
                { name: "Rôles", value: `${guild.roles.cache.size}`, inline: true },
                { name: "Canaux", value: `${guild.channels.cache.size}`, inline: true },
                { name: "Créé le", value: guild.createdAt.toLocaleDateString("fr-FR"), inline: true },
                { name: "Propriétaire", value: `<@${guild.ownerId}>`, inline: true }
              ),
          ],
        });
        break;
      }

      case "membre": {
        const user = interaction.options.getUser("utilisateur");
        if (!user) {
          await interaction.reply({ content: "❌ Utilisateur non trouvé", ephemeral: true });
          return;
        }

        const member = interaction.guild?.members.cache.get(user.id);
        if (!member) {
          await interaction.reply({ content: "❌ Membre non trouvé sur ce serveur", ephemeral: true });
          return;
        }

        const roles = member.roles.cache
          .filter((r) => r.name !== "@everyone")
          .map((r) => r.name)
          .join(", ");

        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(member.displayHexColor === "#000000" ? 0x3498db : member.displayColor)
              .setTitle(`👤 ${member.user.tag}`)
              .setThumbnail(member.user.displayAvatarURL())
              .addFields(
                { name: "ID", value: member.id, inline: true },
                { name: "Surnom", value: member.nickname ?? "Aucun", inline: true },
                { name: "Rejoint le", value: member.joinedAt?.toLocaleDateString("fr-FR") ?? "Inconnu", inline: true },
                { name: "Rôles", value: roles || "Aucun", inline: false }
              ),
          ],
        });
        break;
      }

      case "sync": {
        await interaction.deferReply({ ephemeral: true });

        // Ici on pourrait appeler l'API du site pour forcer la synchronisation
        // Pour l'instant, on affiche juste un message de confirmation

        await interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x2ecc71)
              .setTitle("🔄 Synchronisation")
              .setDescription("Les rôles seront synchronisés lors de la prochaine connexion au site."),
          ],
        });
        break;
      }
    }
  } catch (error) {
    console.error(`Erreur commande ${commandName}:`, error);
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: "❌ Une erreur est survenue", ephemeral: true });
    } else {
      await interaction.reply({ content: "❌ Une erreur est survenue", ephemeral: true });
    }
  }
});

// Démarrer le bot
console.log("🚀 Démarrage du bot ExiledRP...");
client.login(TOKEN);

