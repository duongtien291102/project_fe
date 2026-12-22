import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CaretDown, Check, MagnifyingGlass, X } from '@phosphor-icons/react';
import { FormField } from './FormField.jsx';
import {
    COUNTRY_PHONE_CODES,
    DEFAULT_PHONE_COUNTRY_CODE,
    DEFAULT_PHONE_COUNTRY_ISO,
    POPULAR_COUNTRY_ISOS,
    composePhoneNumber,
    filterCountryPhoneCodes,
    findCountryByDialCode,
    getCountryFlagEmoji,
    splitPhoneNumber,
} from '../../utils/phoneUtils.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

const POPULAR_COUNTRIES = POPULAR_COUNTRY_ISOS.map((iso) =>
    COUNTRY_PHONE_CODES.find((item) => item.iso === iso)
).filter(Boolean);

export function PhoneInputField({
    id,
    label,
    required = false,
    helperText,
    error,
    value = '',
    onChange,
    disabled = false,
    placeholder = '0987612345',
    autoComplete = 'tel-national',
    className = '',
    autoFocus = false,
}) {
    const { locale, tx } = useI18n();
    const isEn = locale === 'en';
    const generatedId = useId();
    const inputId = id || `phone-${generatedId}`;
    const listboxId = `${inputId}-countries`;

    const wrapperRef = useRef(null);
    const triggerRef = useRef(null);
    const searchInputRef = useRef(null);
    const phoneInputRef = useRef(null);
    const listRef = useRef(null);

    const parsed = splitPhoneNumber(value);
    const [selectedCode, setSelectedCode] = useState(parsed.countryCode || DEFAULT_PHONE_COUNTRY_CODE);
    const [selectedIso, setSelectedIso] = useState(
        findCountryByDialCode(parsed.countryCode || DEFAULT_PHONE_COUNTRY_CODE, DEFAULT_PHONE_COUNTRY_ISO).iso
    );
    const [isOpen, setIsOpen] = useState(false);
    const [openUpward, setOpenUpward] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        if (String(value ?? '').trim()) {
            const next = splitPhoneNumber(value);
            if (next.countryCode) {
                setSelectedCode(next.countryCode);
                setSelectedIso((prevIso) => findCountryByDialCode(next.countryCode, prevIso).iso);
            }
        }
    }, [value]);

    const activeCode = String(value ?? '').trim() ? parsed.countryCode : selectedCode;
    const activeCountry = findCountryByDialCode(activeCode, selectedIso);
    const hasError = Boolean(error);
    const describedBy = [
        helperText ? `${inputId}-helper` : null,
        hasError ? `${inputId}-error` : null,
    ]
        .filter(Boolean)
        .join(' ') || undefined;

    const trimmedQuery = searchQuery.trim();
    const isSearching = trimmedQuery.length > 0;
    const filteredCountries = useMemo(
        () => filterCountryPhoneCodes(trimmedQuery),
        [trimmedQuery]
    );

    const flatOptions = useMemo(() => {
        if (isSearching) return filteredCountries;
        return [...POPULAR_COUNTRIES, ...COUNTRY_PHONE_CODES];
    }, [isSearching, filteredCountries]);

    useEffect(() => {
        if (!isOpen) return undefined;

        if (wrapperRef.current) {
            const rect = wrapperRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            setOpenUpward(spaceBelow < 320 && spaceAbove > spaceBelow);
        }

        const focusTimer = requestAnimationFrame(() => {
            searchInputRef.current?.focus();
        });

        const handleOutsidePointer = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
                setSearchQuery('');
            }
        };

        const handleCaptureKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setIsOpen(false);
                setSearchQuery('');
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', handleOutsidePointer, true);
        document.addEventListener('keydown', handleCaptureKeyDown, true);
        return () => {
            cancelAnimationFrame(focusTimer);
            document.removeEventListener('pointerdown', handleOutsidePointer, true);
            document.removeEventListener('keydown', handleCaptureKeyDown, true);
        };
    }, [isOpen]);

    useEffect(() => {
        setActiveIndex(0);
    }, [trimmedQuery, isOpen]);

    useEffect(() => {
        if (!isOpen || !listRef.current) return;
        const activeEl = listRef.current.querySelector(`[data-option-index="${activeIndex}"]`);
        if (activeEl && activeEl.scrollIntoView) {
            activeEl.scrollIntoView({ block: 'nearest' });
        }
    }, [activeIndex, isOpen]);

    const toggleOpen = () => {
        if (disabled) return;
        setIsOpen((prev) => {
            const next = !prev;
            if (!next) {
                setSearchQuery('');
            }
            return next;
        });
    };

    const handleSelectCountry = (country) => {
        setSelectedCode(country.code);
        setSelectedIso(country.iso);
        setIsOpen(false);
        setSearchQuery('');
        if (parsed.localNumber) {
            onChange?.(composePhoneNumber(country.code, parsed.localNumber));
        }
        requestAnimationFrame(() => {
            phoneInputRef.current?.focus();
        });
    };

    const handlePopoverKeyDown = (event) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (flatOptions.length > 0) {
                setActiveIndex((prev) => (prev + 1) % flatOptions.length);
            }
            return;
        }
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (flatOptions.length > 0) {
                setActiveIndex((prev) => (prev - 1 + flatOptions.length) % flatOptions.length);
            }
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            const chosen = flatOptions[activeIndex];
            if (chosen) {
                handleSelectCountry(chosen);
            }
        }
    };

    const handleLocalChange = (e) => {
        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
        if (!digitsOnly) {
            onChange?.('');
            return;
        }
        onChange?.(composePhoneNumber(activeCode, digitsOnly));
    };

    const renderOptionRow = (item, optionIndex) => {
        const isSelected = activeCountry.iso
            ? item.iso === activeCountry.iso && item.code === activeCountry.code
            : item.code === activeCountry.code;
        const isHighlighted = optionIndex === activeIndex;
        const displayName = isEn ? item.nameEn : item.nameVi;

        return (
            <button
                key={`${optionIndex}-${item.iso}-${item.code}`}
                type="button"
                role="option"
                data-option-index={optionIndex}
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(optionIndex)}
                onClick={() => handleSelectCountry(item)}
                className={[
                    'w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer',
                    isHighlighted
                        ? 'bg-primary-soft/80 text-on-surface'
                        : isSelected
                          ? 'bg-surface-recessed/70 text-on-surface'
                          : 'hover:bg-surface-recessed/60 text-on-surface',
                ].join(' ')}
            >
                <span className="text-[18px] leading-none shrink-0" aria-hidden="true">
                    {getCountryFlagEmoji(item.iso)}
                </span>
                <span className="flex-1 min-w-0 truncate font-body text-body-sm">
                    {displayName}
                </span>
                <span className="font-mono text-mono-xs tabular-nums text-on-surface-muted shrink-0">
                    {item.code}
                </span>
                {isSelected ? (
                    <Check
                        size={15}
                        weight="bold"
                        className="text-primary shrink-0"
                        aria-hidden="true"
                    />
                ) : (
                    <span className="w-[15px] shrink-0" aria-hidden="true" />
                )}
            </button>
        );
    };

    return (
        <FormField
            id={inputId}
            label={label}
            required={required}
            helperText={helperText}
            error={error}
            className={className}
        >
            <div ref={wrapperRef} className="relative w-full">
                <div
                    className={[
                        'flex w-full min-h-[44px] items-stretch rounded-control border',
                        'transition-[border-color,box-shadow] duration-150 ease-state-change',
                        disabled ? 'bg-surface-recessed text-on-surface-subtle' : 'bg-surface',
                        hasError
                            ? 'border-status-occupied-dot focus-within:border-status-occupied-dot focus-within:ring-2 focus-within:ring-status-occupied-dot/20'
                            : isOpen
                              ? 'border-primary ring-2 ring-primary/20'
                              : 'border-hairline focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
                    ]
                        .filter(Boolean)
                        .join(' ')}
                >
                    <button
                        ref={triggerRef}
                        type="button"
                        disabled={disabled}
                        aria-haspopup="listbox"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? listboxId : undefined}
                        aria-label={tx(
                            `Chọn mã quốc gia (hiện tại ${activeCountry.nameVi} ${activeCode})`,
                            `Select country code (currently ${activeCountry.nameEn} ${activeCode})`
                        )}
                        onClick={toggleOpen}
                        className="min-w-[96px] shrink-0 px-2.5 flex items-center justify-between gap-1.5 border-r border-hairline bg-surface-recessed/60 hover:bg-surface-recessed rounded-l-[9px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                        <span className="flex items-center gap-1.5">
                            <span className="text-[18px] leading-none" aria-hidden="true">
                                {getCountryFlagEmoji(activeCountry.iso)}
                            </span>
                            <span className="font-mono text-mono-md tabular-nums font-medium text-on-surface">
                                {activeCode}
                            </span>
                        </span>
                        <CaretDown
                            size={13}
                            weight="bold"
                            aria-hidden="true"
                            className={[
                                'text-on-surface-muted transition-transform duration-150 shrink-0',
                                isOpen ? 'rotate-180' : '',
                            ].join(' ')}
                        />
                    </button>
                    <input
                        ref={phoneInputRef}
                        id={inputId}
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        disabled={disabled}
                        required={required}
                        aria-invalid={hasError ? 'true' : 'false'}
                        aria-describedby={describedBy}
                        autoComplete={autoComplete}
                        placeholder={placeholder}
                        value={parsed.localNumber}
                        onChange={handleLocalChange}
                        data-autofocus={autoFocus ? true : undefined}
                        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 rounded-r-[9px] font-mono text-mono-md tabular-nums text-on-surface placeholder:text-on-surface-subtle focus:outline-none disabled:cursor-not-allowed disabled:text-on-surface-subtle"
                    />
                </div>

                {isOpen && (
                    <div
                        role="dialog"
                        aria-label={tx('Danh sách mã quốc gia', 'Country calling codes')}
                        onKeyDown={handlePopoverKeyDown}
                        className={[
                            'absolute left-0 z-50 w-[min(320px,calc(100vw-2.5rem))] rounded-[12px] border border-hairline bg-surface shadow-modal overflow-hidden flex flex-col',
                            openUpward ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]',
                        ].join(' ')}
                    >
                        <div className="p-2 border-b border-hairline bg-surface">
                            <div className="flex items-center gap-2 rounded-[8px] border border-hairline bg-surface-recessed/50 px-2.5 min-h-[36px] focus-within:border-primary focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/15">
                                <MagnifyingGlass
                                    size={15}
                                    className="text-on-surface-subtle shrink-0"
                                    aria-hidden="true"
                                />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={tx(
                                        'Tìm quốc gia hoặc mã vùng...',
                                        'Search country or dial code...'
                                    )}
                                    className="flex-1 min-w-0 bg-transparent text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            searchInputRef.current?.focus();
                                        }}
                                        aria-label={tx('Xóa tìm kiếm', 'Clear search')}
                                        className="text-on-surface-subtle hover:text-on-surface cursor-pointer shrink-0 p-0.5"
                                    >
                                        <X size={13} weight="bold" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div
                            ref={listRef}
                            id={listboxId}
                            role="listbox"
                            className="max-h-[260px] overflow-y-auto py-1 overscroll-contain"
                        >
                            {isSearching ? (
                                filteredCountries.length > 0 ? (
                                    filteredCountries.map((item, idx) => renderOptionRow(item, idx))
                                ) : (
                                    <div className="px-4 py-6 text-center text-body-sm text-on-surface-subtle">
                                        {tx(
                                            'Không tìm thấy quốc gia phù hợp',
                                            'No matching country found'
                                        )}
                                    </div>
                                )
                            ) : (
                                <>
                                    <div className="px-3 pt-1.5 pb-1 font-mono text-[10px] uppercase tracking-[0.06em] text-on-surface-subtle">
                                        {tx('Phổ biến', 'Popular')}
                                    </div>
                                    {POPULAR_COUNTRIES.map((item, idx) => renderOptionRow(item, idx))}
                                    <div className="my-1 border-t border-hairline" />
                                    <div className="px-3 pt-1.5 pb-1 font-mono text-[10px] uppercase tracking-[0.06em] text-on-surface-subtle">
                                        {tx(
                                            `Tất cả quốc gia (${COUNTRY_PHONE_CODES.length})`,
                                            `All countries (${COUNTRY_PHONE_CODES.length})`
                                        )}
                                    </div>
                                    {COUNTRY_PHONE_CODES.map((item, idx) =>
                                        renderOptionRow(item, POPULAR_COUNTRIES.length + idx)
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </FormField>
    );
}

export default PhoneInputField;
