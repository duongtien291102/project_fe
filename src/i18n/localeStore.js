/**
 * Module-level locale store for Vietnamese ('vi') and English ('en').
 * Synchronizes localStorage, <html lang>, document.title, and subscribers
 * so both React components and plain JS utilities/controllers stay in sync.
 */

import { StorageService, STORAGE_KEYS } from '../models/StorageService.js';

export const SUPPORTED_LOCALES = ['vi', 'en'];
export const DEFAULT_LOCALE = 'vi';

const DOCUMENT_TITLES = {
    vi: 'Grand Hotel & Resorts — Hệ thống Lưu trú 5 Sao',
    en: 'Grand Hotel & Resorts — 5-Star Hospitality System',
};

const listeners = new Set();

function normalizeLocale(raw) {
    const val = String(raw || '').trim().toLowerCase();
    return val === 'en' ? 'en' : 'vi';
}

function readInitialLocale() {
    if (typeof window === 'undefined') return DEFAULT_LOCALE;
    try {
        const stored = StorageService.get(STORAGE_KEYS.LANGUAGE, DEFAULT_LOCALE);
        return normalizeLocale(stored);
    } catch {
        return DEFAULT_LOCALE;
    }
}

let currentLocale = readInitialLocale();

function syncDocumentMetadata(locale) {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.title = DOCUMENT_TITLES[locale] || DOCUMENT_TITLES.vi;
}

// Apply metadata on initial module load
syncDocumentMetadata(currentLocale);

export function getLocale() {
    return currentLocale;
}

export function isEnglish(locale = currentLocale) {
    return normalizeLocale(locale) === 'en';
}

export function setStoredLocale(nextLocale) {
    const normalized = normalizeLocale(nextLocale);
    currentLocale = normalized;
    if (typeof window !== 'undefined') {
        StorageService.set(STORAGE_KEYS.LANGUAGE, normalized);
    }
    syncDocumentMetadata(normalized);
    listeners.forEach((listener) => {
        try {
            listener(normalized);
        } catch {
            // Ignore listener errors so other subscribers still update.
        }
    });
    return normalized;
}

export function toggleStoredLocale() {
    return setStoredLocale(currentLocale === 'en' ? 'vi' : 'en');
}

export function subscribeLocale(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function interpolate(template, params) {
    if (!params || typeof params !== 'object') return template;
    return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
        if (Object.prototype.hasOwnProperty.call(params, key) && params[key] !== undefined && params[key] !== null) {
            return String(params[key]);
        }
        return match;
    });
}

/**
 * Translates inline Vietnamese/English copy using the current (or provided) locale.
 * Supports `{key}` placeholder interpolation.
 */
export function tr(vi, en, params, localeOverride) {
    const loc = localeOverride ? normalizeLocale(localeOverride) : currentLocale;
    const raw = loc === 'en' ? (en ?? vi) : vi;
    return params ? interpolate(raw, params) : raw;
}

export function getDateLocaleTag(locale = currentLocale) {
    return isEnglish(locale) ? 'en-US' : 'vi-VN';
}
