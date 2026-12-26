import type { ReactElement } from 'react';
import ModalPortal from './ModalPortal';
import {
  MODAL_ACTIONS,
  MODAL_BODY,
  MODAL_BUTTON,
  MODAL_CARD,
  MODAL_CARD_VIEWPORT_LIMIT,
  MODAL_OVERLAY,
  MODAL_TITLE,
  MODAL_Z_INDEX,
} from './modalScale';
import type { MessageDialogProps } from './MessageDialog.interface';

// The body must not use the theme's "card-body" class: its phone rule shrinks
// the inner spacing to 10.5px with !important.
export default function MessageDialog({
  title,
  titleId,
  testId,
  actions,
  layer = MODAL_Z_INDEX,
  overlayPadding = 0,
  isAnimated = true,
  onOverlayClick,
  children,
}: MessageDialogProps): ReactElement {
  return (
    <ModalPortal>
      <div
        style={{ ...MODAL_OVERLAY, zIndex: layer, padding: overlayPadding }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={onOverlayClick}
      >
        <div
          className={`card mb-0${isAnimated ? ' _modal-enter' : ''} _app-modal-card`}
          data-testid={testId}
          style={{ ...MODAL_CARD, ...MODAL_CARD_VIEWPORT_LIMIT }}
        >
          <div style={MODAL_BODY}>
            {title !== undefined && (
              <h5 id={titleId} className="_modal-title" style={MODAL_TITLE}>
                {title}
              </h5>
            )}
            {children}
            <div style={MODAL_ACTIONS}>
              {actions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className={`btn btn-${action.variant}`}
                  style={MODAL_BUTTON}
                  disabled={action.isDisabled}
                  onClick={action.onClick}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
