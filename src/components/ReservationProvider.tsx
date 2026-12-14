"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { reservations as seedReservations, resources as seedResources, users } from "@/lib/mock-data";
import { fromKey, isPastKey, isWeekend } from "@/lib/date";
import { newId, compareRoomNames } from "@/lib/utils";
import type { NewReservationInput, Reservation, Resource, SessionData } from "@/lib/types";

type CreateResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; error: string };

const byRoomName = (a: Resource, b: Resource) => compareRoomNames(a.name, b.name);

type Store = {
  session: SessionData | null;
  isAdmin: boolean;
  canBook: boolean;
  currentUserId: string | null;
  currentUserName: string;
  reservations: Reservation[];
  resources: Resource[];
  createReservation: (input: NewReservationInput) => CreateResult;
  cancelReservation: (id: string) => void;
  saveResource: (resource: Resource) => void;
  deleteResource: (id: string) => void;
};

const ReservationContext = createContext<Store | null>(null);

export function ReservationProvider({
  session,
  children,
}: {
  session: SessionData | null;
  children: React.ReactNode;
}) {
  const [reservations, setReservations] = useState<Reservation[]>(seedReservations);
  const [resources, setResources] = useState<Resource[]>(() => [...seedResources].sort(byRoomName));

  const isAdmin = session?.role === "admin";
  const canBook = isAdmin;
  const currentUserId = session?.uid ?? null;
  const currentUserName =
    (currentUserId && users.find((u) => u.id === currentUserId)?.name) || "Ziyaretçi";

  const saveResource = useCallback((resource: Resource) => {
    setResources((prev) => {
      const exists = prev.some((r) => r.id === resource.id);
      const next = exists
        ? prev.map((r) => (r.id === resource.id ? resource : r))
        : [...prev, resource];
      return [...next].sort(byRoomName);
    });
  }, []);

  const deleteResource = useCallback((id: string) => {
    setResources((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const createReservation = useCallback(
    (input: NewReservationInput): CreateResult => {
      if (!canBook || !currentUserId) {
        return {
          ok: false,
          error: "Rezervasyon oluşturma yetkiniz yok. Salon talebi için yöneticiye başvurun.",
        };
      }

      const resource = resources.find((r) => r.id === input.resourceId);
      if (!resource) return { ok: false, error: "Salon bulunamadı." };
      if (!input.subject.trim()) return { ok: false, error: "Toplantı konusu zorunludur." };
      if (isPastKey(input.date)) return { ok: false, error: "Geçmiş tarihlerde rezervasyon oluşturulamaz." };
      if (isWeekend(fromKey(input.date)))
        return { ok: false, error: "Hafta sonu (Cumartesi/Pazar) rezervasyon oluşturulamaz." };
      if (input.endMin <= input.startMin)
        return { ok: false, error: "Bitiş saati başlangıçtan sonra olmalıdır." };

      const conflict = reservations.some(
        (r) =>
          r.resourceId === input.resourceId &&
          r.date === input.date &&
          r.status !== "cancelled" &&
          input.startMin < r.endMin &&
          input.endMin > r.startMin,
      );
      if (conflict) {
        return {
          ok: false,
          error:
            "Bu salon ve saat aralığında başka bir rezervasyon var. Lütfen farklı bir saat seçin.",
        };
      }

      const reservation: Reservation = {
        id: newId("new"),
        resourceId: input.resourceId,
        ownerId: currentUserId,
        ownerName: currentUserName,
        subject: input.subject.trim(),
        date: input.date,
        startMin: input.startMin,
        endMin: input.endMin,
        status: resource.requiresApproval ? "pending" : "approved",
        description: input.description?.trim() || undefined,
        attendees: input.attendees,
      };
      setReservations((prev) => [...prev, reservation]);

      // Rezervasyon sahibine e-posta bildirimi (arka planda, hata akışı bozmaz).
      void fetch("/api/mail/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservation,
          resourceName: resource.name,
          location: resource.location,
          scheduleName: resource.scheduleId,
        }),
      }).catch(() => undefined);

      return { ok: true, reservation };
    },
    [canBook, currentUserId, currentUserName, reservations, resources],
  );

  const cancelReservation = useCallback(
    (id: string) => {
      if (!canBook) return;
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "cancelled" } : r)),
      );
    },
    [canBook],
  );

  const value = useMemo(
    () => ({
      session,
      isAdmin,
      canBook,
      currentUserId,
      currentUserName,
      reservations,
      resources,
      createReservation,
      cancelReservation,
      saveResource,
      deleteResource,
    }),
    [
      session,
      isAdmin,
      canBook,
      currentUserId,
      currentUserName,
      reservations,
      resources,
      createReservation,
      cancelReservation,
      saveResource,
      deleteResource,
    ],
  );

  return <ReservationContext.Provider value={value}>{children}</ReservationContext.Provider>;
}

export function useReservations() {
  const ctx = useContext(ReservationContext);
  if (!ctx) throw new Error("useReservations must be used within ReservationProvider");
  return ctx;
}
