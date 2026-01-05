"use client";

import { useSession } from "@/lib/auth-client";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

type DiscordUser = {
  id: string;
  username: string;
  discriminator: string;
  avatar?: string;
};

type CustomUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  discord?: DiscordUser;
};

const StaffPage = () => {
  const { data: session, isPending } = useSession();
  const user = session?.user as CustomUser | undefined;

  return (
    <main className="px-0 pb-6 sm:px-0 sm:pb-10 w-full max-w-4xl mx-auto">
      <div className="w-full mb-6">
        <Image
          src="/staff.png"
          alt="Bannière Staff ExiledRP"
          className="w-full h-auto rounded-lg object-cover"
          width={1200}
          height={400}
          priority
        />
      </div>
      <div className="px-4 sm:px-8">
        <h1 className="text-xl sm:text-2xl font-bold text-[#19BFFF] mb-4 text-center sm:text-left">
          Staff public
        </h1>

        {/* Affichage infos Discord */}
        {isPending ? (
          <div className="flex items-center gap-2 text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Chargement...</span>
          </div>
        ) : user?.discord ? (
          <div className="bg-[#23272A] rounded p-4 mb-4">
            <h2 className="text-lg font-bold mb-2">Infos Discord</h2>
            <pre className="text-xs text-gray-300 overflow-x-auto">
              {JSON.stringify(user.discord, null, 2)}
            </pre>
          </div>
        ) : (
          <div className="text-gray-400">
            <p className="mb-4">
              Connecte-toi avec Discord pour voir tes infos staff.
            </p>
            <Link
              href="/auth/signin"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#19BFFF] text-white rounded-lg hover:bg-[#0ea5e9] transition-colors"
            >
              Se connecter
            </Link>
          </div>
        )}

        {/* Liste du staff, rôles, fiches, etc. */}
      </div>
    </main>
  );
};

export default StaffPage;
