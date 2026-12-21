import { useEffect, useRef, useState } from 'react';

export function useTurnstile({ isOpen, isWalkIn }) {
    const [captchaToken, setCaptchaToken] = useState('');
    const turnstileSiteKey = import.meta?.env?.VITE_TURNSTILE_SITE_KEY || '';
    const turnstileContainerRef = useRef(null);

    useEffect(() => {
        if (!turnstileSiteKey || !isOpen || isWalkIn) return;
        let widgetId = null;
        const renderWidget = () => {
            if (window.turnstile && turnstileContainerRef.current) {
                widgetId = window.turnstile.render(turnstileContainerRef.current, {
                    sitekey: turnstileSiteKey,
                    callback: (token) => setCaptchaToken(token),
                    'expired-callback': () => setCaptchaToken(''),
                });
            }
        };
        if (window.turnstile) {
            renderWidget();
        } else if (!document.getElementById('cf-turnstile-script')) {
            const script = document.createElement('script');
            script.id = 'cf-turnstile-script';
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = renderWidget;
            document.head.appendChild(script);
        }
        return () => {
            if (widgetId != null && window.turnstile) {
                try {
                    window.turnstile.remove(widgetId);
                } catch {
                    // Ignore cleanup error if widget was already removed
                }
            }
        };
    }, [turnstileSiteKey, isOpen, isWalkIn]);

    return {
        captchaToken,
        turnstileSiteKey,
        turnstileContainerRef,
    };
}
