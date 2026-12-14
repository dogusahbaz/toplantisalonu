import { redirect } from "next/navigation";
import { LoginPage } from "@/components/LoginPage";
import { getSession } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  const { next } = await searchParams;

  if (session) redirect("/dashboard");

  const nextPath = next && next.startsWith("/") ? next : "/dashboard";
  return <LoginPage nextPath={nextPath} />;
}
