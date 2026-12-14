export type Schedule = {
  id: string;
  name: string;
  isDefault?: boolean;
  weekStart: number; // 1 = Monday
  daysVisible: number;
  openMin: number;
  closeMin: number;
};

export type Resource = {
  id: string;
  name: string;
  capacity: number;
  location: string;
  scheduleId: string;
  active: boolean;
  requiresApproval: boolean;
  description?: string;
  accent: string; // tailwind gradient classes
  features?: string[];
};

export type ReservationStatus = "approved" | "pending" | "cancelled";

export type Reservation = {
  id: string;
  resourceId: string;
  ownerId: string;
  ownerName: string;
  subject: string;
  date: string; // yyyy-MM-dd
  startMin: number;
  endMin: number;
  status: ReservationStatus;
  description?: string;
  attendees?: number;
};

export type AppUser = {
  id: string;
  name: string;
  email: string;
  username: string;
  role: "Yönetici" | "Kullanıcı" | "Grup Yöneticisi";
  active: boolean;
  group: string;
  lastLogin: string;
};

export type NewReservationInput = {
  resourceId: string;
  date: string;
  startMin: number;
  endMin: number;
  subject: string;
  description?: string;
  attendees?: number;
};

export type SessionData = {
  uid: string;
  role: "admin" | "user";
  email: string;
};
