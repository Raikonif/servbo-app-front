import { request } from "@/lib/auth/client";
import { type Page, type PriceType, toPage } from "@/lib/catalog";
import type { Contact } from "@/lib/contact";

// Quote requests for services (openspec marketplace-sections D2).
export type InquiryStatus = "pending" | "accepted" | "declined" | "cancelled";

export type Inquiry = {
  id: string;
  service: {
    id: string;
    name: string;
    main_thumbnail: string | null;
    price: string;
    currency: string;
    price_type: PriceType;
  };
  customer_name: string;
  provider_name: string;
  message: string;
  preferred_date: string | null; // "YYYY-MM-DD"
  status: InquiryStatus;
  created_at: string;
  responded_at: string | null;
  contact: Contact | null; // the provider, once accepted
};

export const MAX_INQUIRY_MESSAGE = 1000;

export const inquiryKeys = {
  all: ["inquiries"] as const,
  sent: (page: number) => ["inquiries", "sent", page] as const,
};

export type NewInquiry = {
  message: string;
  preferred_date?: string;
  whatsapp?: string;
};

export const createInquiry = (serviceId: string, body: NewInquiry) =>
  request<Inquiry>(
    `/api/products/${encodeURIComponent(serviceId)}/inquiries/`,
    { method: "POST", body, raw: true },
  );

export const getSentInquiries = async (page = 1) =>
  toPage(
    await request<Page<Inquiry>>(`/api/inquiries/sent/?page=${page}`, {
      raw: true,
    }),
  );

export const cancelInquiry = (id: string) =>
  request<Inquiry>(`/api/inquiries/${encodeURIComponent(id)}/cancel/`, {
    method: "POST",
    raw: true,
  });
