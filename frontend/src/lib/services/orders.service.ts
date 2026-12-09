import type {
  CreateOrderRequest,
  OrderConfirmationDTO,
  PromoValidationRequest,
  PromoValidationResponseDTO,
} from "@alamine/shared";
import { apiFetch } from "../api-client";

export async function validatePromoCode(
  payload: PromoValidationRequest
): Promise<PromoValidationResponseDTO> {
  return apiFetch<PromoValidationResponseDTO>("/promos/validate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createOrder(
  payload: CreateOrderRequest
): Promise<OrderConfirmationDTO> {
  return apiFetch<OrderConfirmationDTO>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getOrderConfirmation(
  orderNumber: string,
  token: string
): Promise<OrderConfirmationDTO> {
  const sp = new URLSearchParams({ token });
  return apiFetch<OrderConfirmationDTO>(
    `/orders/${encodeURIComponent(orderNumber)}?${sp.toString()}`,
    { cache: "no-store" }
  );
}
