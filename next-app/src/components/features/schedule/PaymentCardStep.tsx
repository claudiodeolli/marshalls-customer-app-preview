import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  APP_CONTENT_SELECTOR,
  CONTENT_WRAPPER_SELECTOR,
  DESKTOP_MIN_WIDTH_IN_PIXELS,
  STATIC_CARD_CLASS_NAME,
} from './PaymentCardStep.constants';
import type { PaymentCardStepProps, SavedAppContentStyles } from './PaymentCardStep.interface';

function readSavedAppContentStyles(appContent: HTMLElement | null): SavedAppContentStyles {
  return {
    paddingBottom: appContent?.style.getPropertyValue('padding-bottom') ?? '',
    paddingBottomPriority: appContent?.style.getPropertyPriority('padding-bottom') ?? '',
    transitionDuration: appContent?.style.getPropertyValue('transition-duration') ?? '',
    transitionDurationPriority: appContent?.style.getPropertyPriority('transition-duration') ?? '',
  };
}

function readAppContentPaddingBottomInPixels(appContent: HTMLElement | null): number {
  if (appContent === null) {
    return 0;
  }

  const paddingBottomInPixels = parseFloat(getComputedStyle(appContent).paddingBottom);
  return Number.isNaN(paddingBottomInPixels) ? 0 : paddingBottomInPixels;
}

function applyDesktopMeasurementStyles(appContent: HTMLElement | null): void {
  appContent?.style.setProperty('transition-duration', '0s', 'important');
  appContent?.style.setProperty('padding-bottom', '0px', 'important');
}

function restoreAppContentStyles(appContent: HTMLElement | null, savedStyles: SavedAppContentStyles): void {
  if (appContent === null) {
    return;
  }

  if (savedStyles.paddingBottom === '') {
    appContent.style.removeProperty('padding-bottom');
  } else {
    appContent.style.setProperty('padding-bottom', savedStyles.paddingBottom, savedStyles.paddingBottomPriority);
  }

  void getComputedStyle(appContent).paddingBottom;

  if (savedStyles.transitionDuration === '') {
    appContent.style.removeProperty('transition-duration');
  } else {
    appContent.style.setProperty(
      'transition-duration',
      savedStyles.transitionDuration,
      savedStyles.transitionDurationPriority,
    );
  }
}

function measureCardStepOverflow(step: HTMLDivElement): boolean {
  const appContent = document.querySelector<HTMLElement>(APP_CONTENT_SELECTOR);
  const savedStyles = readSavedAppContentStyles(appContent);
  const previousMarginBottom = step.style.marginBottom;
  const isDesktopLayout = window.innerWidth >= DESKTOP_MIN_WIDTH_IN_PIXELS;
  const mobileStructuralPadding = isDesktopLayout ? 0 : readAppContentPaddingBottomInPixels(appContent);

  step.style.marginBottom = '0px';

  if (isDesktopLayout) {
    applyDesktopMeasurementStyles(appContent);
  }

  const contentHeight = document.documentElement.scrollHeight - mobileStructuralPadding;
  const needsBottomSpace = contentHeight > document.documentElement.clientHeight;

  step.style.marginBottom = previousMarginBottom;

  if (isDesktopLayout) {
    restoreAppContentStyles(appContent, savedStyles);
  }

  if (isDesktopLayout && !needsBottomSpace) {
    appContent?.classList.add(STATIC_CARD_CLASS_NAME);
  } else {
    appContent?.classList.remove(STATIC_CARD_CLASS_NAME);
  }

  void document.documentElement.scrollHeight;
  return needsBottomSpace;
}

function formatCardNumber(digits: string): string {
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiryDate(digits: string): string {
  if (digits.length <= 2) {
    return digits;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function PaymentCardStep({
  cardForm,
  setCardForm,
  onConfirmPayment,
  onBack,
  confirmModal,
}: PaymentCardStepProps): ReactElement {
  const [needsBottomSpace, setNeedsBottomSpace] = useState<boolean | null>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const step = stepRef.current;

    if (step === null) {
      return undefined;
    }

    let frame = 0;
    const measure = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const needsSpace = measureCardStepOverflow(step);

        if (window.scrollY !== scrollY) {
          window.scrollTo(window.scrollX, scrollY);
        }

        setNeedsBottomSpace(needsSpace);
      });
    };

    const content = document.querySelector<HTMLElement>(CONTENT_WRAPPER_SELECTOR);
    const observer = new ResizeObserver(measure);
    observer.observe(step);

    if (content !== null) {
      observer.observe(content);
    }

    window.addEventListener('resize', measure);
    measure();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      const scrollY = window.scrollY;
      document.querySelector<HTMLElement>(APP_CONTENT_SELECTOR)?.classList.remove(STATIC_CARD_CLASS_NAME);
      void document.documentElement.scrollHeight;

      if (window.scrollY !== scrollY) {
        window.scrollTo(window.scrollX, scrollY);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={stepRef}
        className={`_payment-card-step${needsBottomSpace === true ? ' _payment-card-step--scrollable' : ''}${needsBottomSpace === false ? ' _payment-card-step--static' : ''}`}
        style={{ maxWidth: 480, margin: '0 auto', marginBottom: needsBottomSpace ? 28 : 0 }}
      >
        <div className="card">
          <div className="card-header" style={{ padding: '16px 20px' }}>
            <h6 style={{ margin: 0, fontWeight: 700, color: '#5e5873' }}>Dados do Cartão</h6>
          </div>
          <div className="card-body">
            <div className="form-group mb-1">
              <label style={{ fontSize: 13, color: '#6e6b7b', display: 'block', marginBottom: 4 }}>
                Número do cartão
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="0000 0000 0000 0000"
                maxLength={19}
                value={cardForm.number}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '');
                  const formattedNumber = formatCardNumber(digits);
                  setCardForm((currentForm) => ({ ...currentForm, number: formattedNumber }));
                }}
              />
            </div>
            <div className="form-group mb-1">
              <label style={{ fontSize: 13, color: '#6e6b7b', display: 'block', marginBottom: 4 }}>
                Nome do titular
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Nome impresso no cartão"
                value={cardForm.name}
                onChange={(event) => setCardForm((currentForm) => ({ ...currentForm, name: event.target.value }))}
              />
            </div>
            <div className="row">
              <div className="col-6">
                <div className="form-group mb-1">
                  <label style={{ fontSize: 13, color: '#6e6b7b', display: 'block', marginBottom: 4 }}>Validade</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="MM/AA"
                    maxLength={5}
                    value={cardForm.expiry}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, '');
                      const formattedExpiry = formatExpiryDate(digits);
                      setCardForm((currentForm) => ({ ...currentForm, expiry: formattedExpiry }));
                    }}
                  />
                </div>
              </div>
              <div className="col-6">
                <div className="form-group mb-1">
                  <label style={{ fontSize: 13, color: '#6e6b7b', display: 'block', marginBottom: 4 }}>CVV</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="000"
                    maxLength={4}
                    value={cardForm.cvv}
                    onChange={(event) =>
                      setCardForm((currentForm) => ({ ...currentForm, cvv: event.target.value.replace(/\D/g, '') }))
                    }
                  />
                </div>
              </div>
            </div>
            <button
              onClick={onConfirmPayment}
              className="btn btn-primary"
              style={{ width: '100%', borderRadius: 24, fontWeight: 700, marginTop: 10 }}
            >
              Finalizar pagamento
            </button>
          </div>
        </div>
        <button
          onClick={onBack}
          className="_payment-card-back"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#6e6b7b',
            fontWeight: 600,
            fontSize: 14,
            marginTop: 12,
            padding: '4px 0',
          }}
        >
          ← Voltar
        </button>
      </div>
      {confirmModal}
    </>
  );
}
