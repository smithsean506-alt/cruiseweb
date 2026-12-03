import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BACKGROUND_CURRENCY, BACKGROUND_PRICE_AMOUNT } from "@/lib/background-pricing";

const PAYPAL_GATEWAY = "https://connector-gateway.lovable.dev/paypal";

interface PayPalCredentials {
  lovableApiKey: string;
  paypalApiKey: string;
}

function getPayPalCredentials(): PayPalCredentials {
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  const paypalApiKey = process.env["PAYPAL_API_KEY"];
  if (!lovableApiKey || !paypalApiKey) {
    throw new Error("PayPal checkout is not ready yet.");
  }
  return { lovableApiKey, paypalApiKey };
}

async function paypalRequest(
  path: string,
  method: "GET" | "POST",
  credentials: PayPalCredentials,
  body?: Record<string, unknown>,
  requestId?: string,
): Promise<unknown> {
  const response = await fetch(`${PAYPAL_GATEWAY}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${credentials.lovableApiKey}`,
      "X-Connection-Api-Key": credentials.paypalApiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(requestId ? { "PayPal-Request-Id": requestId } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`PayPal request failed [${response.status}]: ${errorBody}`);
    throw new Error("PayPal couldn’t complete that step. Please try again.");
  }

  return response.json();
}

const amountSchema = z.object({ currency_code: z.string(), value: z.string() });
const captureSchema = z.object({
  id: z.string(),
  status: z.string(),
  amount: amountSchema,
});
const orderSchema = z.object({
  id: z.string().optional(),
  status: z.string(),
  purchase_units: z.array(z.object({
    custom_id: z.string().optional(),
    amount: amountSchema,
    payments: z.object({ captures: z.array(captureSchema).optional() }).optional(),
  })),
});

export const createBackgroundPayPalOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: existing, error: existingError } = await context.supabase
      .from("custom_background_entitlements")
      .select("user_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (existingError) throw new Error("Couldn’t check your background purchase.");
    if (existing) throw new Error("Your custom backgrounds are already unlocked.");

    const credentials = getPayPalCredentials();
    const rawOrder = await paypalRequest("/v2/checkout/orders", "POST", credentials, {
      intent: "CAPTURE",
      purchase_units: [{
        custom_id: context.userId,
        description: "CRUISE custom backgrounds — one-time unlock",
        amount: { currency_code: BACKGROUND_CURRENCY, value: BACKGROUND_PRICE_AMOUNT },
      }],
    }, crypto.randomUUID());
    const parsed = z.object({ id: z.string(), status: z.string() }).safeParse(rawOrder);
    if (!parsed.success) {
      console.error("PayPal order response did not contain an order id.");
      throw new Error("PayPal couldn’t start checkout. Please try again.");
    }
    return { orderId: parsed.data.id };
  });

export const captureBackgroundPayPalOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    orderId: z.string().min(5).max(128).regex(/^[A-Za-z0-9-]+$/),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: existing, error: existingError } = await context.supabase
      .from("custom_background_entitlements")
      .select("user_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (existingError) throw new Error("Couldn’t check your background purchase.");
    if (existing) return { unlocked: true };

    const credentials = getPayPalCredentials();
    const rawOrder = await paypalRequest(
      `/v2/checkout/orders/${encodeURIComponent(data.orderId)}`,
      "GET",
      credentials,
    );
    const orderResult = orderSchema.safeParse(rawOrder);
    if (!orderResult.success) {
      console.error("PayPal order lookup returned an unexpected response.");
      throw new Error("We couldn’t verify that PayPal payment.");
    }

    const order = orderResult.data;
    const purchase = order.purchase_units[0];
    if (
      !purchase
      || purchase.custom_id !== context.userId
      || purchase.amount.currency_code !== BACKGROUND_CURRENCY
      || purchase.amount.value !== BACKGROUND_PRICE_AMOUNT
      || (order.status !== "APPROVED" && order.status !== "COMPLETED")
    ) {
      throw new Error("That PayPal order doesn’t match this account or the R99 background unlock.");
    }

    const capturedOrder = order.status === "COMPLETED"
      ? order
      : orderSchema.safeParse(await paypalRequest(
          `/v2/checkout/orders/${encodeURIComponent(data.orderId)}/capture`,
          "POST",
          credentials,
          {},
          data.orderId,
        )).data;

    if (!capturedOrder || capturedOrder.status !== "COMPLETED") {
      throw new Error("PayPal hasn’t confirmed the payment yet.");
    }

    const capturedPurchase = capturedOrder.purchase_units[0];
    const capture = capturedPurchase?.payments?.captures?.find((item) => item.status === "COMPLETED");
    if (
      !capturedPurchase
      || capturedPurchase.custom_id !== context.userId
      || capturedPurchase.amount.currency_code !== BACKGROUND_CURRENCY
      || capturedPurchase.amount.value !== BACKGROUND_PRICE_AMOUNT
      || !capture
      || capture.amount.currency_code !== BACKGROUND_CURRENCY
      || capture.amount.value !== BACKGROUND_PRICE_AMOUNT
    ) {
      throw new Error("PayPal hasn’t confirmed the full R99 payment for this account.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin
      .from("custom_background_entitlements")
      .upsert({ user_id: context.userId, paypal_capture_id: capture.id }, { onConflict: "user_id" });
    if (saveError) {
      console.error("Verified PayPal capture could not be recorded:", saveError.message);
      throw new Error("Your payment was received, but unlocking is delayed. Please try again shortly.");
    }

    return { unlocked: true };
  });