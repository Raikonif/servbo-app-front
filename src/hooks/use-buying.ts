"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useRefreshSession,
  useSession,
  useSetSession,
} from "@/hooks/use-session";
import { useRouter } from "@/i18n/navigation";
import {
  acceptOffer,
  activateBuyer,
  type BuyRequest,
  buyKeys,
  closeBuyRequest,
  createBuyRequest,
  createOffer,
  declineOffer,
  getBuyRequest,
  getMyBuyRequests,
  getSentOffers,
  type NewBuyRequest,
  type NewOffer,
  renewBuyRequest,
  withdrawOffer,
} from "@/lib/buying";
import { catalogKeys, getMyListings } from "@/lib/catalog";

const retryUnlessClientError = (count: number, error: Error) => {
  const status = (error as { status?: number }).status ?? 0;
  return !(status >= 400 && status < 500) && count < 2;
};

// The detail as this visitor sees it: the owner gets the offers, an offerer
// their own offer. Keyed by user too, so signing in or out refetches.
export function useBuyRequest(id: string, initial: BuyRequest | null) {
  const { data: session, isPending: sessionPending } = useSession();
  const userId = session?.user?.id ?? null;
  return useQuery({
    queryKey: [...buyKeys.detail(id), userId],
    queryFn: () => getBuyRequest(id),
    enabled: !sessionPending,
    placeholderData: initial ?? undefined,
    retry: retryUnlessClientError,
  });
}

export function useMyBuyRequests(page: number) {
  return useQuery({
    queryKey: buyKeys.mine(page),
    queryFn: () => getMyBuyRequests(page),
    placeholderData: (previous) => previous,
  });
}

export function useSentOffers(page: number) {
  return useQuery({
    queryKey: buyKeys.sentOffers(page),
    queryFn: () => getSentOffers(page),
    placeholderData: (previous) => previous,
  });
}

// Published listings to attach to an offer.
export function useMyListings(enabled: boolean) {
  return useQuery({
    queryKey: catalogKeys.myListings,
    queryFn: getMyListings,
    enabled,
    staleTime: 60_000,
    select: (listings) =>
      listings.filter((listing) => listing.is_published !== false),
  });
}

// After any write: every buying query, and the server-rendered list (its
// offer counts) for this tab.
function useAfterBuyingWrite() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return () => {
    void queryClient.invalidateQueries({ queryKey: buyKeys.all });
    router.refresh();
  };
}

export function useCreateBuyRequest() {
  const refreshSession = useRefreshSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewBuyRequest) => createBuyRequest(body),
    onSuccess: (_request, body) => {
      void queryClient.invalidateQueries({ queryKey: buyKeys.all });
      // The inline WhatsApp was saved to the profile too.
      if (body.whatsapp) refreshSession();
    },
  });
}

export function useActivateBuyer() {
  const setSession = useSetSession();
  return useMutation({
    mutationFn: activateBuyer,
    onSuccess: (user) => {
      if (user) setSession(user);
    },
  });
}

export function useRequestAction(id: string) {
  const onSuccess = useAfterBuyingWrite();
  return useMutation({
    mutationFn: (action: "close" | "renew") =>
      action === "close" ? closeBuyRequest(id) : renewBuyRequest(id),
    onSuccess,
  });
}

export function useCreateOffer(requestId: string) {
  const onSuccess = useAfterBuyingWrite();
  const refreshSession = useRefreshSession();
  return useMutation({
    mutationFn: (body: NewOffer) => createOffer(requestId, body),
    onSuccess: (_offer, body) => {
      if (body.whatsapp) refreshSession();
      onSuccess();
    },
  });
}

type OfferAction =
  | { action: "accept"; id: string; whatsapp?: string }
  | { action: "decline" | "withdraw"; id: string };

export function useOfferAction() {
  const onSuccess = useAfterBuyingWrite();
  const refreshSession = useRefreshSession();
  return useMutation({
    mutationFn: (input: OfferAction) =>
      input.action === "accept"
        ? acceptOffer(input.id, input.whatsapp)
        : input.action === "decline"
          ? declineOffer(input.id)
          : withdrawOffer(input.id),
    onSuccess: (_offer, input) => {
      if (input.action === "accept" && input.whatsapp) refreshSession();
      onSuccess();
    },
  });
}
