"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRefreshSession } from "@/hooks/use-session";
import {
  cancelInquiry,
  createInquiry,
  getSentInquiries,
  inquiryKeys,
  type NewInquiry,
} from "@/lib/inquiries";

export function useSentInquiries(page: number) {
  return useQuery({
    queryKey: inquiryKeys.sent(page),
    queryFn: () => getSentInquiries(page),
    placeholderData: (previous) => previous,
  });
}

export function useCreateInquiry(serviceId: string) {
  const queryClient = useQueryClient();
  const refreshSession = useRefreshSession();
  return useMutation({
    mutationFn: (body: NewInquiry) => createInquiry(serviceId, body),
    onSuccess: (_inquiry, body) => {
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.all });
      // The inline WhatsApp was saved to the profile too.
      if (body.whatsapp) refreshSession();
    },
  });
}

export function useCancelInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelInquiry(id),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.all }),
  });
}
