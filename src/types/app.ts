export type AppChannel = {
  id: string;
  name: string;
  title?: string;
  icon?: string;
  description?: string;
  active: boolean;
  order?: number;
};

export type RegistrationProfile = {
  uid: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  city: string;
  email: string;
  phone: string;
  role: "receiver" | "transmitter" | "admin" | "user";
  verificationStatus: "profile_created" | "pending" | "approved" | "rejected";
  selectedChannels?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type SelectedChannelPlan = {
  channelId: string;
  channelName: string;
  channelIcon?: string;
  plan: "1_month" | "6_months" | "12_months";
  price: number;
};

export const PLAN_OPTIONS = [
  {
    id: "1_month",
    label: "1 miesiąc",
    months: 1,
    price: 49,
  },
  {
    id: "6_months",
    label: "6 miesięcy",
    months: 6,
    price: 249,
  },
  {
    id: "12_months",
    label: "12 miesięcy",
    months: 12,
    price: 449,
  },
] as const;
