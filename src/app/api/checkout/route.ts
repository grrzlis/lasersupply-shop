import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { PRODUCTS } from '@/lib/products';
import type { Product } from '@/types/product';

const SUPPORTED_LOCALES = ['en', 'lt', 'de', 'fr', 'es', 'pl', 'lv', 'et'] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

const ALLOWED_COUNTRIES: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] = [
  'LT', 'LV', 'EE', 'PL', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'DK', 'SE', 'FI', 'IE',
  'SK', 'CZ', 'PT', 'HU', 'RO', 'BG', 'SI', 'HR', 'GR', 'LU', 'CY', 'MT',
  'GB', 'NO', 'CH',
];

interface CheckoutItemPayload {
  id: string;
  quantity: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { items?: CheckoutItemPayload[]; locale?: string };
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    const locale: SupportedLocale = SUPPORTED_LOCALES.includes(body?.locale as SupportedLocale)
      ? (body.locale as SupportedLocale)
      : 'en';

    const validItems: Array<{ product: Product; quantity: number }> = [];
    for (const item of rawItems) {
      if (!item?.id) continue;
      const product = PRODUCTS.find((p) => p.id === item.id);
      const quantity = Math.floor(Number(item.quantity));
      if (!product || !Number.isFinite(quantity) || quantity <= 0) continue;
      validItems.push({ product, quantity });
    }

    if (validItems.length === 0) {
      return NextResponse.json({ error: 'No valid products in cart' }, { status: 400 });
    }

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json(
        { error: 'STRIPE_SECRET_KEY not configured.' },
        { status: 500 }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_STORE_DOMAIN || 'https://lasersupply.org';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: locale as Stripe.Checkout.SessionCreateParams.Locale,
      success_url: `${origin}/${locale}?session_id={CHECKOUT_SESSION_ID}&success=true`,
      cancel_url: `${origin}/${locale}`,
      shipping_address_collection: {
        allowed_countries: ALLOWED_COUNTRIES,
      },
      phone_number_collection: {
        enabled: true,
      },
      metadata: {
        order_items: JSON.stringify(validItems.map((it) => ({ id: it.product.id, q: it.quantity }))),
        locale,
      },
      line_items: validItems.map(({ product, quantity }) => ({
        quantity,
        price_data: {
          currency: 'eur',
          unit_amount: Math.round(product.price * 100),
          product_data: {
            name: product.name_i18n?.[locale] || product.name,
            ...(product.images && product.images.length > 0 ? { images: [product.images[0]] } : {}),
          },
        },
      })),
    });

    return NextResponse.json({ url: session.url });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Stripe Checkout Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
