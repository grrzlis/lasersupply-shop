'use client';

import React from 'react';
import { Product } from '@/types/product';
import { useCartStore } from '@/lib/cart-store';
import { X, Check, Gauge, ShieldCheck, Truck, Wrench, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { Locale } from '@/lib/i18n';
import { messages } from '@/lib/translations';
import { laserTypeLabel, settingLabel, badgeLabel } from '@/lib/laser-type';
import { specLabel } from '@/lib/spec-label';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-semibold text-[#242423]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function renderFormattedDescription(text: string) {
  const lines = text.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    nodes.push(
      <ul key={`ul-${keyPrefix}`} className="list-disc pl-5 space-y-1">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2).trim());
      return;
    }
    flushList(idx);
    if (line.startsWith('#### ')) {
      nodes.push(
        <h4 key={idx} className="text-xs font-bold uppercase tracking-wider text-[#242423] pt-2">
          {renderInlineBold(line.slice(5).trim())}
        </h4>
      );
    } else if (line.startsWith('### ')) {
      nodes.push(
        <h3 key={idx} className="text-sm font-bold text-[#242423] pt-1">
          {renderInlineBold(line.slice(4).trim())}
        </h3>
      );
    } else {
      nodes.push(<p key={idx}>{renderInlineBold(line)}</p>);
    }
  });
  flushList(lines.length);
  return nodes;
}

const successBannerCopy: Record<Locale, { title: string; body: string }> = {
  en: {
    title: 'Thank you! Your order is confirmed.',
    body: 'We have received your payment and will email your tracking number once dispatched.',
  },
  lt: {
    title: 'Ačiū! Jūsų užsakymas patvirtintas.',
    body: 'Gavome jūsų apmokėjimą. Išsiuntę prekes atsiųsime siuntos sekimo numerį el. paštu.',
  },
  de: {
    title: 'Vielen Dank! Ihre Bestellung ist bestätigt.',
    body: 'Wir haben Ihre Zahlung erhalten und senden Ihnen die Sendungsnummer per E-Mail.',
  },
  fr: {
    title: 'Merci ! Votre commande est confirmée.',
    body: 'Nous avons bien reçu votre paiement et vous enverrons le numéro de suivi par e-mail.',
  },
  es: {
    title: '¡Gracias! Tu pedido está confirmado.',
    body: 'Hemos recibido tu pago y te enviaremos el número de seguimiento por correo.',
  },
  pl: {
    title: 'Dziękujemy! Twoje zamówienie zostało potwierdzone.',
    body: 'Otrzymaliśmy płatność. Numer przesyłki wyślemy e-mailem po nadaniu paczki.',
  },
  lv: {
    title: 'Paldies! Jūsu pasūtījums ir apstiprināts.',
    body: 'Esam saņēmuši maksājumu un nosūtīsim izsekošanas numuru uz e-pastu pēc izsūtīšanas.',
  },
  et: {
    title: 'Aitäh! Teie tellimus on kinnitatud.',
    body: 'Oleme makse kätte saanud ja saadame jälgimisnumbri e-postiga pärast väljasaatmist.',
  },
};

export function OrderSuccessBanner({ locale = 'en' }: { locale?: Locale }) {
  const [visible, setVisible] = React.useState(true);
  const clearCart = useCartStore((state) => state.clearCart);
  const copy = successBannerCopy[locale] || successBannerCopy.en;

  React.useEffect(() => {
    clearCart();
  }, [clearCart]);

  if (!visible) return null;

  return (
    <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-950">
      <div className="max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </span>
          <div className="text-sm">
            <span className="font-bold mr-2">{copy.title}</span>
            <span className="text-emerald-900">{copy.body}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="p-1 text-emerald-800 hover:text-emerald-950 shrink-0"
          aria-label={{ en: 'Close', lt: 'Uždaryti', de: 'Schließen', fr: 'Fermer', es: 'Cerrar', pl: 'Zamknij', lv: 'Aizvērt', et: 'Sulge' }[locale] || 'Close'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ProductModal({
  product,
  locale = 'en',
  isOpen,
  onClose,
}: {
  product: Product | null;
  locale?: Locale;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { addItem, openCart } = useCartStore();
  const [added, setAdded] = React.useState(false);
  const [selectedImgIdx, setSelectedImgIdx] = React.useState(0);
  const t = messages[locale] || messages.en;

  React.useEffect(() => {
    setSelectedImgIdx(0);
    setAdded(false);
  }, [product?.id]);

  if (!isOpen || !product) return null;

  const handleAdd = () => {
    addItem(product, 1);
    setAdded(true);
    openCart();
    onClose();
  };

  const title = product.name_i18n?.[locale] || product.name;
  const fullDesc = product.full_description_i18n?.[locale] || product.full_description || product.description_i18n?.[locale] || product.description;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-[#ffffff] text-[#242423] w-full max-w-4xl max-h-[92vh] overflow-y-auto border border-[#e5e5e5] shadow-2xl relative flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-[#f5f5f5] hover:bg-[#242423] hover:text-[#ffffff] p-2 transition-colors border border-[#e5e5e5]"
          aria-label={locale === 'lt' ? 'Uždaryti' : locale === 'de' ? 'Schließen' : locale === 'fr' ? 'Fermer' : locale === 'es' ? 'Cerrar' : locale === 'pl' ? 'Zamknij' : locale === 'lv' ? 'Aizvērt' : locale === 'et' ? 'Sulge' : 'Close'}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
          {/* Left: Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square w-full bg-[#f9f9f9] border border-[#e5e5e5] overflow-hidden">
              <Image
                src={product.images[selectedImgIdx] || product.images[0]}
                alt={title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                priority
              />
              {product.badge && (
                <span className="absolute top-3 left-3 bg-[#f5cb5c] text-[#242423] font-extrabold text-[11px] tracking-tight px-2.5 py-1 uppercase border border-[#242423]/10">
                  {badgeLabel(product.badge, locale)}
                </span>
              )}
            </div>

            {/* Thumbnail selector if multiple images */}
            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImgIdx(idx)}
                    className={`relative w-16 h-16 shrink-0 border-2 transition-all ${
                      selectedImgIdx === idx ? 'border-[#f5cb5c] scale-95' : 'border-[#e5e5e5] hover:border-[#242423]'
                    }`}
                  >
                    <Image src={img} alt={`${title} ${idx + 1}`} fill className="object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Value Guarantees */}
            <div className="grid grid-cols-2 gap-2 pt-2 text-[12px] text-[#5f5e58]">
              <div className="flex items-center gap-2 p-2 bg-[#f9f9f9] border border-[#f0f0f0]">
                <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium text-emerald-800 text-[11px]">{t.freeTrackedShipping || 'Free Tracked Shipping'}</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-[#f9f9f9] border border-[#f0f0f0]">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium text-[11px]">{t.moneyBackGuarantee || '30-Day Guarantee'}</span>
              </div>
            </div>
          </div>

          {/* Right: Detailed Info */}
          <div className="flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono text-[#888888] uppercase tracking-wider">
                <span>SKU: {product.supplier_sku}</span>
                <span>•</span>
                <span className="text-[#242423] font-bold">{laserTypeLabel(product.laser_type, locale)}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-[#242423] leading-snug">
                {title}
              </h2>

              {/* Price Row */}
              <div className="flex items-baseline gap-3 py-2 border-y border-[#f0f0f0]">
                <span className="text-3xl font-black text-[#242423]">
                  {product.price.toFixed(2)} €
                </span>
                {product.compare_at_price && (
                  <span className="text-sm text-[#888888] line-through font-mono">
                    {product.compare_at_price.toFixed(2)} €
                  </span>
                )}
                <span className="text-xs text-[#2e7d32] font-bold bg-[#e8f5e9] px-2 py-0.5 ml-auto">
                  {(t as any).inStock || 'In Stock · Ready to Ship'}
                </span>
              </div>

              {/* Laser Power / Specs Highlight */}
              <div className="flex items-center gap-2 text-xs font-mono bg-[#f7f7f7] border border-[#e5e5e5] p-2.5">
                <Gauge className="w-4 h-4 text-[#f5cb5c] shrink-0" />
                <span>{settingLabel(product.recommended_power, locale)}</span>
              </div>

              {/* Comprehensive Description Body */}
              <div className="text-sm text-[#444444] leading-relaxed space-y-2 max-h-60 overflow-y-auto pr-2">
                {renderFormattedDescription(fullDesc)}
              </div>

              {/* Specs Grid */}
              {product.specs && Object.keys(product.specs).length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#f0f0f0]">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#242423]">
                    {(t as any).techSpecs || 'Technical Specifications'}:
                  </h4>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {Object.entries(product.specs).map(([key, val]) => (
                      <div key={key} className="bg-[#fafafa] p-1.5 border border-[#eeeeee]">
                        <span className="text-[#888888] block text-[10px]">{specLabel(key, locale)}</span>
                        <span className="font-semibold text-[#242423] truncate block">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-[#f0f0f0]">
              <button
                onClick={handleAdd}
                className={`w-full py-3.5 px-6 font-extrabold text-sm uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 ${
                  added
                    ? 'bg-[#2e7d32] text-[#ffffff]'
                    : 'bg-[#9f241d] hover:bg-[#8c1f19] text-white'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>{t.addedToCart}</span>
                  </>
                ) : (
                  <>
                    <span>{t.addToCart}</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
