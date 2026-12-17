import { useTranslations } from "next-intl";

interface OrderSummaryProps {
  subtotal: number;
  savings: number;
  shippingCost: number;
  estimatedTotal: number;
  itemCount: number;
  onProceedToPayment?: () => void;
  isProcessing?: boolean;
  buttonText?: string;
  hideButton?: boolean;
  disabled?: boolean;
  disabledMessage?: string;
}

export function OrderSummary({
  subtotal,
  savings,
  shippingCost,
  estimatedTotal,
  itemCount,
  onProceedToPayment,
  isProcessing = false,
  buttonText,
  hideButton = false,
  disabled = false,
  disabledMessage,
}: OrderSummaryProps) {
  const t = useTranslations("OrderSummary");

  return (
    <div className="bg-white border rounded-xs p-6">
      <h3 className="font-bold text-lb-navy text-lg mb-6">{t("title")}</h3>

      <div className="space-y-4 mb-4">
        <div className="flex justify-between text-lb-muted">
          <span>{t("subtotalItems", { count: itemCount })}</span>
          <span className="font-medium">RM{subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center text-lb-muted">
          <div className="flex items-center gap-1">
            <span>{t("savings")}</span>
            <svg
              className="w-4 h-4 text-lb-steel"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <span className="font-medium text-green-600">
            -RM{savings.toFixed(2)}
          </span>
        </div>

        <div className="border-t border-dotted border-lb-line my-4"></div>

        <div className="flex justify-between text-lb-muted">
          <span>{t("shipping")}</span>
          <span className={`font-medium ${shippingCost === 0 ? 'text-lb-steel' : 'text-lb-muted'}`}>
            {shippingCost === 0 ? t("selectDeliveryArea") : `RM${shippingCost.toFixed(2)}`}
          </span>
        </div>

        <div className="flex justify-between text-lb-muted">
          <span>{t("taxes")}</span>
          <span className="font-medium text-lb-muted">{t("shownAtCheckout")}</span>
        </div>
      </div>

      <div className="border-t border-dotted border-lb-line pt-4 mb-6">
        <div className="flex justify-between items-center">
          <span className="text-lb-muted font-semibold">{t("estimatedTotal")}</span>
          <span className="text-2xl font-bold text-lb-panel">
            RM{estimatedTotal.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Proceed Button - hidden when hideButton is true */}
      {!hideButton && (
        <div>
          <button
            onClick={onProceedToPayment}
            disabled={isProcessing || disabled}
            className="w-full py-3.5 rounded-xs font-semibold text-white mb-3 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            style={{
              background: disabled ? "#9CA3AF" : "#E8453C",
            }}
          >
            {isProcessing ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {t("processing")}
              </span>
            ) : (
              buttonText || t("proceedToPayment")
            )}
          </button>
          {disabled && disabledMessage && (
            <p className="text-center text-sm text-amber-600">{disabledMessage}</p>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 text-xs text-lb-muted">
        <svg
          className="w-4 h-4 shrink-0 mt-0.5"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
            clipRule="evenodd"
          />
        </svg>
        <span>{t("promoCoinHint")}</span>
      </div>
    </div>
  );
}
