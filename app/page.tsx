import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isPlatformOps } from "@/lib/tenant";
import LandingPage from "@/components/marketing/LandingPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Crossing — The Operating System for Modern Card Shops",
  description:
    "Crossing helps card stores buy smarter, manage inventory in the cloud, move cards across a dealer network, and see true margins in real time.",
};

export default async function Home() {
  // Signed-in users go straight to their app; everyone else sees the landing page.
  const user = await getCurrentUser();
  if (user) redirect(isPlatformOps(user) ? "/platform" : "/workbench");
  return <LandingPage />;
}
