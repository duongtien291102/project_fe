const FOCUSABLE_SELECTOR = [
    'a[href]',
    'area[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'iframe',
    'object',
    'embed',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function focusWithoutScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
        el.focus({ preventScroll: true });
    } catch {
        el.focus();
    }
}

export function isElementFocusable(el) {
    if (!el || typeof el.focus !== 'function') return false;
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
    if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
}

export function getFocusableElements(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isElementFocusable);
}

function isValidRestoreTarget(el) {
    if (!el || el === document.body || el === document.documentElement) return false;
    if (!document.contains(el)) return false;
    return isElementFocusable(el);
}

let activeModalLocks = 0;
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';
let savedRootInert = false;
let savedRootAriaHidden = null;
let modalStack = [];
let sessionOriginFocusEl = null;
let sessionOriginContainerEl = null;
let lastModalClosedAt = 0;

export function lockPageForModal() {
    if (typeof document === 'undefined') return;
    if (activeModalLocks === 0) {
        savedBodyOverflow = document.body.style.overflow;
        savedBodyPaddingRight = document.body.style.paddingRight;

        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (scrollbarWidth > 0) {
            const currentPadding = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
            document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
        }

        const rootEl = document.getElementById('root');
        if (rootEl) {
            savedRootInert = Boolean(rootEl.inert);
            savedRootAriaHidden = rootEl.getAttribute('aria-hidden');
            rootEl.inert = true;
            rootEl.setAttribute('aria-hidden', 'true');
        }
    }
    activeModalLocks += 1;
}

export function unlockPageForModal() {
    if (typeof document === 'undefined') return;
    activeModalLocks = Math.max(0, activeModalLocks - 1);
    if (activeModalLocks === 0) {
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.paddingRight = savedBodyPaddingRight;

        const rootEl = document.getElementById('root');
        if (rootEl) {
            rootEl.inert = savedRootInert;
            if (!savedRootInert) {
                rootEl.removeAttribute('inert');
            }
            if (savedRootAriaHidden === null) {
                rootEl.removeAttribute('aria-hidden');
            } else {
                rootEl.setAttribute('aria-hidden', savedRootAriaHidden);
            }
        }
    }
}

export function isRecentModalSwap() {
    return (
        activeModalLocks > 0 ||
        (lastModalClosedAt > 0 && Date.now() - lastModalClosedAt < 150)
    );
}

export function captureOriginFocus() {
    const active = document.activeElement;
    if (active && active !== document.body && active !== document.documentElement) {
        if (!active.closest?.('[role="dialog"]')) {
            sessionOriginFocusEl = active;
            sessionOriginContainerEl = active.closest?.('article, aside, section, main') || null;
        }
        return active;
    }
    return sessionOriginFocusEl;
}

export function registerModal(modalId) {
    modalStack.push(modalId);
}

export function unregisterModal(modalId) {
    modalStack = modalStack.filter((id) => id !== modalId);
    lastModalClosedAt = Date.now();
}

export function isTopModal(modalId) {
    return modalStack[modalStack.length - 1] === modalId;
}

export function trapTabKey(event, panel) {
    if (!panel) return;
    const focusables = getFocusableElements(panel);
    if (focusables.length === 0) {
        event.preventDefault();
        focusWithoutScroll(panel);
        return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement;

    if (event.shiftKey) {
        if (!panel.contains(current) || current === panel || current === first) {
            event.preventDefault();
            focusWithoutScroll(last);
        }
    } else if (!panel.contains(current) || current === last) {
        event.preventDefault();
        focusWithoutScroll(first);
    }
}

export function enforceFocusInside(event, panel) {
    if (!panel || panel.contains(event.target)) return;
    const focusables = getFocusableElements(panel);
    focusWithoutScroll(focusables[0] || panel);
}

export function focusInitialElement(panel) {
    if (!panel) return;
    const autoTarget = panel.querySelector('[data-autofocus], [autofocus]');
    if (autoTarget && isElementFocusable(autoTarget)) {
        focusWithoutScroll(autoTarget);
    } else {
        focusWithoutScroll(panel);
    }
}

export function restoreFocusAfterModal(previousFocus) {
    const tryRestore = (target) => {
        if (!isValidRestoreTarget(target)) return false;
        focusWithoutScroll(target);
        return document.activeElement === target;
    };

    let restored = false;
    if (tryRestore(previousFocus)) {
        restored = true;
    } else if (activeModalLocks === 0) {
        if (tryRestore(sessionOriginFocusEl)) {
            restored = true;
        } else if (sessionOriginContainerEl && document.contains(sessionOriginContainerEl)) {
            const fallbackInContainer = getFocusableElements(sessionOriginContainerEl)[0];
            if (tryRestore(fallbackInContainer)) {
                restored = true;
            }
        }
        if (!restored) {
            const mainFallback = document.querySelector(
                'main h1[tabindex="-1"], main button:not([disabled])'
            );
            tryRestore(mainFallback);
        }
    }

    if (activeModalLocks === 0) {
        queueMicrotask(() => {
            if (activeModalLocks === 0) {
                sessionOriginFocusEl = null;
                sessionOriginContainerEl = null;
            }
        });
    }
}
