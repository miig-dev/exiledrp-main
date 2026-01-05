/**
 * Utilitaire pour récupérer et synchroniser les rôles Discord
 */

const DISCORD_GUILD_ID = process.env.DISCORD_GUILD_ID;

type DiscordRoleType = {
  id: string;
  name: string;
  color: number;
  position: number;
};

type DiscordMemberResponse = {
  roles: string[]; // IDs des rôles
  nick?: string;
  joined_at?: string;
};

/**
 * Récupère les rôles d'un utilisateur Discord depuis le serveur
 * Utilise l'endpoint OAuth2 @me/guilds/{guild.id}/member qui nécessite le scope "guilds.members.read"
 */
export async function fetchDiscordUserRoles(
  accessToken: string,
  _userId: string
): Promise<DiscordRoleType[]> {
  if (!DISCORD_GUILD_ID) {
    console.warn("⚠️ DISCORD_GUILD_ID non défini dans .env");
    return [];
  }

  try {
    // Utiliser l'endpoint OAuth2 pour récupérer le membre avec ses rôles
    // Cet endpoint retourne aussi les objets rôles complets si le scope est correct
    const memberResponse = await fetch(
      `https://discord.com/api/v10/users/@me/guilds/${DISCORD_GUILD_ID}/member`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!memberResponse.ok) {
      const errorText = await memberResponse.text();
      console.warn(
        `Impossible de récupérer le membre Discord: ${memberResponse.status} - ${errorText}`
      );
      
      // Si l'utilisateur n'est pas sur le serveur, retourner un tableau vide
      if (memberResponse.status === 404) {
        console.warn("L'utilisateur n'est pas membre du serveur Discord");
        return [];
      }
      
      return [];
    }

    const member: DiscordMemberResponse = await memberResponse.json();

    if (!member.roles || member.roles.length === 0) {
      console.log("L'utilisateur n'a aucun rôle sur le serveur Discord");
      return [];
    }

    // Si on a un Bot Token, on peut récupérer les noms des rôles
    if (process.env.DISCORD_BOT_TOKEN) {
      const rolesResponse = await fetch(
        `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/roles`,
        {
          headers: {
            Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (rolesResponse.ok) {
        const allRoles: DiscordRoleType[] = await rolesResponse.json();
        const userRoles = allRoles.filter((role) =>
          member.roles.includes(role.id)
        );

        console.log(
          `✅ Rôles Discord récupérés: ${userRoles.map((r) => r.name).join(", ")}`
        );

        return userRoles;
      }
    }

    // Sans Bot Token, on crée des rôles avec juste les IDs
    // Les noms seront les IDs (pas idéal mais fonctionnel)
    const userRoles: DiscordRoleType[] = member.roles.map((roleId) => ({
      id: roleId,
      name: `Role-${roleId.slice(-4)}`, // Nom temporaire basé sur les 4 derniers caractères de l'ID
      color: 0,
      position: 0,
    }));

    console.log(
      `⚠️ Rôles Discord récupérés (sans noms, Bot Token recommandé): ${member.roles.length} rôles`
    );

    return userRoles;
  } catch (error) {
    console.error("Erreur lors de la récupération des rôles Discord:", error);
    return [];
  }
}

/**
 * Synchronise les rôles Discord avec la base de données
 */
import { prisma } from "./prisma";

export async function syncDiscordRolesWithPrisma(
  userId: string,
  discordRoles: DiscordRoleType[]
): Promise<string[]> {
  const roleNames: string[] = [];

  for (const discordRole of discordRoles) {
    // Chercher ou créer le rôle dans la base de données
    let role = await prisma.role.findFirst({
      where: { discordId: discordRole.id },
    });

    if (!role) {
      // Si le rôle n'existe pas, le créer
      role = await prisma.role.create({
        data: {
          name: discordRole.name,
          discordId: discordRole.id,
        },
      });
    } else if (role.name !== discordRole.name) {
      // Mettre à jour le nom si différent
      role = await prisma.role.update({
        where: { id: role.id },
        data: { name: discordRole.name },
      });
    }

    roleNames.push(role.name);

    // Vérifier si l'utilisateur a déjà ce rôle
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });

    if (user && !user.roles.some((r: { id: string }) => r.id === role.id)) {
      // Ajouter le rôle à l'utilisateur
      await prisma.user.update({
        where: { id: userId },
        data: {
          roles: {
            connect: { id: role.id },
          },
        },
      });
    }
  }

  // Retirer les rôles Discord qui ne sont plus assignés
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  });

  if (user) {
    const discordRoleIds = discordRoles.map((r) => r.id);
    const rolesToRemove = user.roles.filter(
      (r: { discordId: string | null }) =>
        r.discordId && !discordRoleIds.includes(r.discordId)
    );

    for (const roleToRemove of rolesToRemove) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          roles: {
            disconnect: { id: roleToRemove.id },
          },
        },
      });
    }
  }

  return roleNames;
}
