/**
 * React context providing reactive VI/EN language switching across the app.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
    getDateLocaleTag,
    getLocale,
    isEnglish,
    setStoredLocale,
    subscribeLocale,
    tr,
} from './localeStore.js';

const I18nContext = createContext({
    locale: 'vi',
    isEn: false,
    dateLocaleTag: 'vi-VN',
    setLocale: () => {},
    toggleLocale: () => {},
    tx: (vi, en, params) => tr(vi, en, params, 'vi'),
});

export function I18nProvider({ children }) {
    const [locale, setLocaleState] = useState(() => getLocale());

    useEffect(() => {
        return subscribeLocale((nextLocale) => {
            setLocaleState(nextLocale);
        });
    }, []);

    // Persist the new language, then hard-reload the page so every screen,
    // cached label and data formatter re-renders in the selected language.
    const applyLocaleAndReload = useCallback((nextLocale) => {
        const normalized = String(nextLocale || '').trim().toLowerCase() === 'en' ? 'en' : 'vi';
        if (normalized === getLocale()) return;
        setStoredLocale(normalized);
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    }, []);

    const setLocale = useCallback(
        (nextLocale) => applyLocaleAndReload(nextLocale),
        [applyLocaleAndReload]
    );

    const toggleLocale = useCallback(
        () => applyLocaleAndReload(getLocale() === 'en' ? 'vi' : 'en'),
        [applyLocaleAndReload]
    );

    const tx = useCallback(
        (vi, en, params) => tr(vi, en, params, locale),
        [locale]
    );

    const value = useMemo(
        () => ({
            locale,
            isEn: isEnglish(locale),
            dateLocaleTag: getDateLocaleTag(locale),
            setLocale,
            toggleLocale,
            tx,
        }),
        [locale, setLocale, toggleLocale, tx]
    );

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
    return useContext(I18nContext);
}
