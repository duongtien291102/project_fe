import React from 'react';

const SIZE_CLASSES = {
    sm: 'h-8 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-10 w-auto',
};

export function BrandMark({
    size = 'md',
    decorative = false,
    className = '',
    alt = 'Grand Hotel & Resorts',
}) {
    const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    return (
        <img
            src={import.meta.env.BASE_URL + 'images/brand-logo.png'}
            alt={decorative ? '' : alt}
            aria-hidden={decorative ? 'true' : undefined}
            decoding="async"
            className={`${sizeClass} object-contain shrink-0 select-none ${className}`.trim()}
        />
    );
}
