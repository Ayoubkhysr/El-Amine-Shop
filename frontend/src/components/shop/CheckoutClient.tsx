"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import type {
  PromoValidationResponseDTO,
  PublicSiteSettingsDTO,
} from "@alamine/shared";
import { getCartLineKey, useCart } from "@/context/CartContext";
import { createOrder, validatePromoCode } from "@/lib/services/orders.service";
import { ApiClientError } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";

const TUNISIAN_GOVERNORATES = [
  "Tunis",
  "Ariana",
  "Ben Arous",
  "Manouba",
  "Nabeul",
  "Zaghouan",
  "Bizerte",
  "Béja",
  "Jendouba",
  "Le Kef",
  "Siliana",
  "Sousse",
  "Monastir",
  "Mahdia",
  "Sfax",
  "Kairouan",
  "Kasserine",
  "Sidi Bouzid",
  "Gabès",
  "Médenine",
  "Tataouine",
  "Gafsa",
  "Tozeur",
  "Kébili",
];

const checkoutSchema = z.object({
  shippingName: z
    .string()
    .trim()
    .min(3, "Veuillez indiquer votre nom et prénom (3 caractères minimum)."),
  shippingPhone: z
    .string()
    .trim()
    .regex(
      /^[+\d\s()-]{8,20}$/,
      "Veuillez saisir un numéro de téléphone tunisien valide (ex. 22 000 000)."
    ),
  shippingEmail: z
    .string()
    .trim()
    .email("Veuillez saisir une adresse email valide.")
    .or(z.literal(""))
    .optional(),
  shippingGovernorate: z.string().min(2, "Veuillez sélectionner votre gouvernorat."),
  shippingCity: z.string().trim().min(2, "Veuillez indiquer votre ville ou délégation."),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Veuillez saisir votre adresse complète (rue, immeuble, repère)."),
  notes: z.string().trim().max(500, "500 caractères maximum.").optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

interface CheckoutClientProps {
  settings: PublicSiteSettingsDTO;
}

export function CheckoutClient({ settings }: CheckoutClientProps) {
  const router = useRouter();
  const { items, subtotal, isHydrated, clearCart } = useCart();

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResponseDTO | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shippingName: "",
      shippingPhone: "",
      shippingEmail: "",
      shippingGovernorate: "Tunis",
      shippingCity: "",
      shippingAddress: "",
      notes: "",
    },
  });

  const selectedGovernorate = watch("shippingGovernorate");

  const matchedZone = useMemo(() => {
    const target = selectedGovernorate.trim().toLowerCase();
    return (
      settings.deliveryZones.find((z) =>
        z.governorates.some((g) => g.trim().toLowerCase() === target)
      ) ?? null
    );
  }, [selectedGovernorate, settings.deliveryZones]);

  const effectiveSubtotal = appliedPromo ? appliedPromo.subtotal : subtotal;
  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const afterDiscount = Math.max(0, effectiveSubtotal - discountAmount);

  const zoneFee = matchedZone ? matchedZone.fee : settings.defaultShippingFee;
  const freeThreshold =
    matchedZone && matchedZone.freeShippingThreshold !== null
      ? matchedZone.freeShippingThreshold
      : settings.freeShippingThreshold;
  const freeShippingApplied = freeThreshold > 0 && afterDiscount >= freeThreshold;
  const shippingCost = freeShippingApplied ? 0 : zoneFee;
  const total = Math.round((afterDiscount + shippingCost) * 1000) / 1000;

  const enabledPaymentMethods = settings.paymentMethods.filter((m) => m.enabled);
  const activePaymentMethod = enabledPaymentMethods[0] ?? {
    code: "COD",
    label: "Paiement à la livraison",
    description: "Réglez en espèces à la réception de votre colis.",
    enabled: true,
  };

  async function handleApplyPromo() {
    const code = promoInput.trim();
    if (!code) {
      setPromoError("Veuillez saisir un code promo.");
      return;
    }
    setPromoLoading(true);
    setPromoError(null);
    try {
      const result = await validatePromoCode({
        code,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
        })),
        governorate: selectedGovernorate,
      });
      setAppliedPromo(result);
      setPromoInput(result.code);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(
        err instanceof ApiClientError
          ? err.message
          : "Impossible de vérifier ce code promo."
      );
    } finally {
      setPromoLoading(false);
    }
  }

  function handleRemovePromo() {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  }

  async function onSubmit(values: CheckoutFormValues) {
    if (items.length === 0) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const order = await createOrder({
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
        })),
        promoCode: appliedPromo?.code ?? null,
        paymentMethod: activePaymentMethod.code,
        shippingName: values.shippingName,
        shippingPhone: values.shippingPhone,
        shippingEmail: values.shippingEmail?.trim() || null,
        shippingAddress: values.shippingAddress,
        shippingCity: values.shippingCity,
        shippingGovernorate: values.shippingGovernorate,
        notes: values.notes?.trim() || null,
      });

      clearCart();
      router.push(
        `/commande/${encodeURIComponent(order.orderNumber)}?token=${encodeURIComponent(
          order.receiptToken
        )}`
      );
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : "Une erreur est survenue lors de l'enregistrement de votre commande. Veuillez réessayer."
      );
      setIsSubmitting(false);
    }
  }

  if (!isHydrated) {
    return (
      <section className="boutique-container py-16">
        <div className="h-72 animate-pulse bg-cream border border-hairline" />
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="boutique-container py-16">
        <div className="flex flex-col items-center justify-center border border-hairline bg-cream/60 px-6 py-20 text-center">
          <ShoppingBag className="h-10 w-10 stroke-[1.3] text-bronze" aria-hidden="true" />
          <h2 className="mt-5 font-serif text-3xl font-medium text-ink">
            Votre panier est vide
          </h2>
          <p className="mt-2.5 max-w-md text-sm text-ink-body">
            Ajoutez au moins un article à votre panier avant de passer commande.
          </p>
          <Link
            href="/produits"
            className="btn-gold-primary mt-7 inline-flex min-h-12 items-center gap-4 px-7 text-xs font-semibold uppercase tracking-[0.12em]"
          >
            <span>Découvrir nos produits</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="boutique-container py-14 sm:py-20">
      {/* Progress Steps */}
      <ol
        aria-label="Étapes de commande"
        className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-hairline pb-5 text-xs font-semibold uppercase tracking-[0.14em]"
      >
        <li className="text-ink-muted">
          <Link href="/panier" className="hover:text-bronze">
            1. Panier
          </Link>
        </li>
        <li aria-current="step" className="text-bronze">
          2. Livraison &amp; validation
        </li>
        <li className="text-ink-muted">3. Confirmation</li>
      </ol>

      {submitError ? (
        <div
          role="alert"
          className="mb-8 flex items-start gap-3 border border-danger/35 bg-danger-bg p-4 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      ) : null}

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Left: Validated Delivery Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="lg:col-span-7 space-y-10"
        >
          {/* Section 1: Coordonnées & Livraison */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Adresse de livraison
            </span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
              Vos <em>coordonnées</em>
            </h2>

            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingName"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Nom complet *
                </label>
                <input
                  id="shippingName"
                  type="text"
                  autoComplete="name"
                  placeholder="Ex. Amira Ben Salem"
                  aria-invalid={!!errors.shippingName}
                  aria-describedby={errors.shippingName ? "shippingName-error" : undefined}
                  {...register("shippingName")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.shippingName ? (
                  <p id="shippingName-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="shippingPhone"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Téléphone *
                </label>
                <input
                  id="shippingPhone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Ex. +216 22 000 000"
                  aria-invalid={!!errors.shippingPhone}
                  aria-describedby={errors.shippingPhone ? "shippingPhone-error" : undefined}
                  {...register("shippingPhone")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.shippingPhone ? (
                  <p id="shippingPhone-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingPhone.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="shippingEmail"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Email <span className="font-normal text-ink-muted">(optionnel)</span>
                </label>
                <input
                  id="shippingEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="Ex. amira@exemple.tn"
                  aria-invalid={!!errors.shippingEmail}
                  aria-describedby={errors.shippingEmail ? "shippingEmail-error" : undefined}
                  {...register("shippingEmail")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.shippingEmail ? (
                  <p id="shippingEmail-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingEmail.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="shippingGovernorate"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Gouvernorat *
                </label>
                <select
                  id="shippingGovernorate"
                  aria-invalid={!!errors.shippingGovernorate}
                  aria-describedby={
                    errors.shippingGovernorate ? "shippingGovernorate-error" : "zone-hint"
                  }
                  {...register("shippingGovernorate")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink focus:border-bronze focus:outline-none cursor-pointer"
                >
                  {TUNISIAN_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
                {matchedZone ? (
                  <p id="zone-hint" className="mt-1.5 text-xs text-bronze">
                    Zone {matchedZone.name} • Délai estimé : {matchedZone.estimatedDays}
                  </p>
                ) : null}
                {errors.shippingGovernorate ? (
                  <p id="shippingGovernorate-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingGovernorate.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="shippingCity"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Ville / Délégation *
                </label>
                <input
                  id="shippingCity"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Ex. La Marsa, El Menzah..."
                  aria-invalid={!!errors.shippingCity}
                  aria-describedby={errors.shippingCity ? "shippingCity-error" : undefined}
                  {...register("shippingCity")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.shippingCity ? (
                  <p id="shippingCity-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingCity.message}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingAddress"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Adresse complète *
                </label>
                <input
                  id="shippingAddress"
                  type="text"
                  autoComplete="street-address"
                  placeholder="Rue, numéro, résidence ou point de repère"
                  aria-invalid={!!errors.shippingAddress}
                  aria-describedby={
                    errors.shippingAddress ? "shippingAddress-error" : undefined
                  }
                  {...register("shippingAddress")}
                  className="h-12 w-full border border-hairline bg-surface px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.shippingAddress ? (
                  <p id="shippingAddress-error" className="mt-1.5 text-xs text-danger">
                    {errors.shippingAddress.message}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="notes"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink"
                >
                  Note de commande <span className="font-normal text-ink-muted">(optionnel)</span>
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  placeholder="Prénom pour un cadeau personnalisé, mot sur la carte, préférence d'horaire..."
                  aria-invalid={!!errors.notes}
                  aria-describedby={errors.notes ? "notes-error" : undefined}
                  {...register("notes")}
                  className="w-full border border-hairline bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-bronze focus:outline-none"
                />
                {errors.notes ? (
                  <p id="notes-error" className="mt-1.5 text-xs text-danger">
                    {errors.notes.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Section 2: Payment Method */}
          <div className="border-t border-hairline pt-8">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Mode de règlement
            </span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
              Paiement à la <em>livraison</em>
            </h2>

            <div className="mt-5 border border-bronze bg-cream p-5">
              <div className="flex items-start gap-3.5">
                <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-bronze" aria-hidden="true" />
                <div>
                  <strong className="block text-sm font-semibold text-ink">
                    {activePaymentMethod.label}
                  </strong>
                  <p className="mt-1 text-xs leading-relaxed text-ink-body">
                    {activePaymentMethod.description}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Submit CTA */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold-primary flex min-h-13 w-full items-center justify-center gap-4 px-8 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  <span>Validation de votre commande...</span>
                </>
              ) : (
                <>
                  <span>
                    Confirmer la commande •{" "}
                    {formatPrice(total, settings.currency, settings.locale)}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-bronze shrink-0" aria-hidden="true" />
              <span>
                Les prix, stocks et remises sont vérifiés automatiquement par notre serveur lors de la confirmation.
              </span>
            </p>
          </div>
        </form>

        {/* Right: Order Summary + Promo Code */}
        <aside className="lg:col-span-5">
          <div className="border border-hairline bg-cream p-6 sm:p-8 lg:sticky lg:top-28">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Récapitulatif
            </span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
              Votre sélection
            </h2>

            {/* Items list */}
            <ul className="mt-6 divide-y divide-hairline border-t border-hairline">
              {items.map((item) => {
                const lineKey = getCartLineKey(item.productId, item.variantId);
                return (
                  <li key={lineKey} className="flex gap-3.5 py-4">
                    <div className="relative h-18 w-16 shrink-0 overflow-hidden bg-subtle">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-serif text-lg font-medium leading-snug text-ink">
                        {item.name}
                      </p>
                      {item.variantLabel ? (
                        <p className="text-xs text-ink-muted">{item.variantLabel}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-ink-muted">
                        Qté : {item.quantity}
                      </p>
                    </div>
                    <strong className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                      {formatPrice(
                        item.price * item.quantity,
                        settings.currency,
                        settings.locale
                      )}
                    </strong>
                  </li>
                );
              })}
            </ul>

            {/* Promo Code Box */}
            <div className="border-t border-hairline pt-5">
              <label
                htmlFor="promoCodeInput"
                className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-bronze"
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Code promo</span>
              </label>

              {appliedPromo ? (
                <div className="flex items-center justify-between gap-2 border border-success/30 bg-success-bg px-4 py-3 text-xs text-success">
                  <div className="flex items-center gap-2 min-w-0">
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate font-semibold">
                      {appliedPromo.code} appliqué (-
                      {formatPrice(
                        appliedPromo.discountAmount,
                        settings.currency,
                        settings.locale
                      )}
                      )
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    aria-label="Retirer le code promo"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center hover:bg-surface/60 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="promoCodeInput"
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      if (promoError) setPromoError(null);
                    }}
                    placeholder="Saisissez votre code"
                    className="h-11 min-w-0 flex-1 border border-hairline bg-surface px-3.5 text-xs uppercase tracking-wider text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-muted/75 focus:border-bronze focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={promoLoading}
                    onClick={handleApplyPromo}
                    className="min-h-11 border border-ink bg-ink px-4 text-xs font-semibold uppercase tracking-[0.1em] text-cream transition-colors hover:bg-bronze hover:border-bronze disabled:opacity-50 cursor-pointer"
                  >
                    {promoLoading ? "..." : "Appliquer"}
                  </button>
                </div>
              )}

              {promoError ? (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {promoError}
                </p>
              ) : null}
            </div>

            {/* Totals Breakdown */}
            <dl className="mt-6 space-y-3 border-t border-hairline pt-5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-body">Sous-total</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatPrice(effectiveSubtotal, settings.currency, settings.locale)}
                </dd>
              </div>

              {discountAmount > 0 ? (
                <div className="flex items-center justify-between text-success">
                  <dt>Remise ({appliedPromo?.code})</dt>
                  <dd className="font-semibold tabular-nums">
                    -{formatPrice(discountAmount, settings.currency, settings.locale)}
                  </dd>
                </div>
              ) : null}

              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-ink-body">
                  <Truck className="h-4 w-4 text-bronze" aria-hidden="true" />
                  <span>Livraison ({selectedGovernorate})</span>
                </dt>
                <dd className="font-medium tabular-nums text-ink">
                  {freeShippingApplied ? (
                    <span className="font-semibold text-success">Offerte</span>
                  ) : (
                    formatPrice(shippingCost, settings.currency, settings.locale)
                  )}
                </dd>
              </div>

              <div className="flex items-baseline justify-between border-t border-hairline pt-4">
                <dt className="font-serif text-2xl font-medium text-ink">Total à payer</dt>
                <dd className="font-serif text-3xl font-semibold tabular-nums text-ink">
                  {formatPrice(total, settings.currency, settings.locale)}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
