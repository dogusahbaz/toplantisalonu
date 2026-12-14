import { AppShell } from "@/components/AppShell";
import { ReservationProvider } from "@/components/ReservationProvider";
import { getSession } from "@/lib/session";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <ReservationProvider session={session}>
      <AppShell session={session}>{children}</AppShell>
    </ReservationProvider>
  );
}
