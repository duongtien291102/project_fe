import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
    ArrowRight,
    Bed,
    Buildings,
    CalendarCheck,
    Clock,
    Compass,
    LockSimple,
    Ruler,
    Users,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi } from '../../../utils/dateUtils.js';
import { getRoomDescription, resolveAvailabilityState } from '../../../utils/roomUtils.js';
import { Button, StatusPill } from '../../../components/ui/index.js';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateRoomMetaText } from '../../../i18n/domainTranslations.js';

function RoomPhoto({ src, alt, className = '' }) {
    const { tx } = useI18n();
    const [hasError, setHasError] = useState(false);

    if (!src || hasError) {
        return (
            <div
                aria-label={alt}
                className={`bg-surface-recessed flex flex-col items-center justify-center gap-2 text-on-surface-subtle p-6 ${className}`}
            >
                <Buildings size={32} weight="regular" aria-hidden="true" />
                <span className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                    {tx('Ảnh kiến trúc phòng', 'Room photography')}
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setHasError(true)}
            className={className}
        />
    );
}

function RoomSpecs({ room, iconSize = 16 }) {
    const { locale, tx } = useI18n();
    const specs = [
        { Icon: Bed, text: translateRoomMetaText(room.beds || '1 Giường King', locale) },
        { Icon: Ruler, text: room.size || '42 m²' },
        {
            Icon: Users,
            text: tx(
                `Tối đa ${room.maxGuests || 2} khách`,
                `Up to ${room.maxGuests || 2} guests`
            ),
        },
        { Icon: Compass, text: translateRoomMetaText(room.view || 'Hướng biển', locale) },
    ];

    return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 font-body text-body-sm text-on-surface-muted">
            {specs.map(({ Icon, text }, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 min-w-0">
                    <Icon size={iconSize} weight="regular" className="text-on-surface-subtle shrink-0" aria-hidden="true" />
                    <span className="truncate">{text}</span>
                </span>
            ))}
        </div>
    );
}

function NextAvailableSuffix({ date }) {
    const { tx } = useI18n();
    if (!date) return null;
    return (
        <>
            {tx(' · Trống lại từ ', ' · Next available ')}
            <span className="font-mono font-semibold tabular-nums">
                {formatDateVi(date)}
            </span>
        </>
    );
}

function RoomAvailabilityBadge({ room, searchIncludesToday }) {
    const { tx } = useI18n();
    const state = resolveAvailabilityState(room);
    if (state === 'AVAILABLE') return <StatusPill tone="available" label={tx('Còn trống', 'Available')} />;
    if (state === 'HELD') return <StatusPill tone="pending" label={tx('Đang giữ chỗ', 'Held')} />;
    if (state === 'OCCUPIED') return <StatusPill tone="occupied" label={tx('Đang thuê', 'Occupied')} />;
    if (state === 'CLEANING') return <StatusPill tone="info" label={tx('Đang dọn', 'Cleaning')} />;
    if (state === 'MAINTENANCE') return <StatusPill tone="neutral" label={tx('Bảo trì', 'Maintenance')} />;
    if (searchIncludesToday && room?.status === 'Đã đặt') {
        return <StatusPill tone="pending" label={tx('Đã đặt', 'Reserved')} />;
    }
    return <StatusPill tone="occupied" label={tx('Đã kín ngày này', 'Unavailable')} />;
}

function RoomAvailabilityNote({ room }) {
    const { tx } = useI18n();
    const state = resolveAvailabilityState(room);
    if (state === 'HELD') {
        return (
            <div className="bg-status-pending-bg/70 text-status-pending-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                <Clock size={15} weight="fill" className="shrink-0" aria-hidden="true" />
                <span>{tx('Có khách đang chờ thanh toán VietQR', 'A guest is completing VietQR payment')}</span>
            </div>
        );
    }
    if (state === 'OCCUPIED') {
        return (
            <div className="bg-status-occupied-bg/60 text-status-occupied-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                <Bed size={15} weight="regular" className="shrink-0" aria-hidden="true" />
                <span>
                    {tx('Phòng hiện đang có khách lưu trú', 'Currently occupied')}
                    <NextAvailableSuffix date={room?.nextAvailableDate} />
                </span>
            </div>
        );
    }
    if (state === 'CLEANING') {
        return (
            <div className="bg-status-info-bg/70 text-status-info-text rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                <Clock size={15} weight="regular" className="shrink-0" aria-hidden="true" />
                <span>
                    {tx('Phòng đang được dọn dẹp vệ sinh', 'Housekeeping in progress')}
                    <NextAvailableSuffix date={room?.nextAvailableDate} />
                </span>
            </div>
        );
    }
    if (state === 'BOOKED' && room?.nextAvailableDate) {
        return (
            <div className="bg-surface-recessed text-on-surface-muted rounded-control px-3 py-2 font-body text-[12px] leading-[16px] flex items-center gap-2">
                <CalendarCheck size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                <span>
                    {tx('Trống lại từ ', 'Next available ')}
                    <span className="font-mono font-semibold text-on-surface tabular-nums">
                        {formatDateVi(room.nextAvailableDate)}
                    </span>
                </span>
            </div>
        );
    }
    return null;
}

function RoomPriceBlock({ room, nights, isLead = false }) {
    const { tx } = useI18n();
    const state = resolveAvailabilityState(room);
    const estimatedTotal =
        Number(room?.estimatedTotal) > 0 && Number(room?.nights) === nights
            ? Number(room.estimatedTotal)
            : (Number(room?.price) || 0) * nights;

    return (
        <div className="min-w-0">
            <div>
                <span
                    className={[
                        'font-mono font-semibold text-on-surface tabular-nums',
                        isLead ? 'text-title-md' : 'text-mono-md',
                    ].join(' ')}
                >
                    {formatVND(room.price)}
                </span>
                <span className="font-body text-body-sm text-on-surface-subtle">
                    {' '}{tx('/ đêm', '/ night')}
                </span>
            </div>
            {state === 'AVAILABLE' && (
                <p className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                    {tx(
                        `Tổng dự kiến (${nights} đêm): ${formatVND(estimatedTotal)}`,
                        `Est. total (${nights} ${nights === 1 ? 'night' : 'nights'}): ${formatVND(estimatedTotal)}`
                    )}
                </p>
            )}
        </div>
    );
}

function RoomActionButtons({
    room,
    nights,
    enterTriggeredBtnRef,
    onOpenDetail,
    onBookRoom,
    onApplySuggestedDates,
}) {
    const { tx } = useI18n();
    const state = resolveAvailabilityState(room);

    const handleBookKeyDown = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) enterTriggeredBtnRef.current = e.currentTarget;
    };

    const handleBookKeyUp = (e) => {
        if (e.key === 'Enter' && enterTriggeredBtnRef.current === e.currentTarget) {
            enterTriggeredBtnRef.current = null;
            e.preventDefault();
            e.stopPropagation();
            (onBookRoom || onOpenDetail)?.(room);
        }
    };

    const handleBookBlur = (e) => {
        if (enterTriggeredBtnRef.current === e.currentTarget) enterTriggeredBtnRef.current = null;
    };

    if (state === 'AVAILABLE') {
        return (
            <div onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <Button variant="secondary" size="md" aria-label={tx(`Xem chi tiết ${room.name}`, `View details for ${room.name}`)} onClick={() => onOpenDetail?.(room)} className="px-4 shrink-0">
                    {tx('Xem chi tiết', 'Details')}
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    aria-label={tx(`Đặt phòng ${room.name}`, `Book ${room.name}`)}
                    rightIcon={<ArrowRight size={16} weight="bold" aria-hidden="true" />}
                    onKeyDown={handleBookKeyDown}
                    onKeyUp={handleBookKeyUp}
                    onBlur={handleBookBlur}
                    onClick={(e) => {
                        e.stopPropagation();
                        (onBookRoom || onOpenDetail)?.(room);
                    }}
                    className="px-4 shrink-0"
                >
                    {tx('Đặt phòng', 'Book now')}
                </Button>
            </div>
        );
    }

    if (state === 'HELD' || state === 'BOOKED' || state === 'OCCUPIED' || state === 'CLEANING') {
        return (
            <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-wrap items-center justify-end gap-2 shrink-0"
            >
                {room?.nextAvailableDate && (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onApplySuggestedDates?.(room.nextAvailableDate, nights);
                        }}
                    >
                        {tx(`Đổi sang ${formatDateVi(room.nextAvailableDate)}`, `Switch to ${formatDateVi(room.nextAvailableDate)}`)}
                    </Button>
                )}
                <Button
                    variant="secondary"
                    size="sm"
                    aria-label={tx(`Xem chi tiết ${room.name}`, `View details for ${room.name}`)}
                    rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                    onClick={() => onOpenDetail?.(room)}
                    className={state === 'HELD' ? 'shrink-0' : undefined}
                >
                    {tx('Xem chi tiết', 'Details')}
                </Button>
            </div>
        );
    }

    return (
        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            <button
                type="button"
                disabled
                aria-disabled="true"
                title={tx('Phòng hiện đang bảo trì', 'Room under maintenance')}
                className="min-h-[44px] px-4 rounded-control bg-surface-recessed border border-hairline text-on-surface-subtle font-label text-label-md whitespace-nowrap inline-flex items-center justify-center gap-1.5 opacity-75 cursor-not-allowed shrink-0"
            >
                <LockSimple size={15} weight="regular" aria-hidden="true" />
                <span>{tx('Bảo trì', 'Maintenance')}</span>
            </button>
        </div>
    );
}

export function RoomCard({
    room,
    isLead = false,
    nights,
    searchIncludesToday,
    revealProps,
    enterTriggeredBtnRef,
    onOpenDetail,
    onBookRoom,
    onApplySuggestedDates,
}) {
    const { locale, tx } = useI18n();
    const isMaintenance = resolveAvailabilityState(room) === 'MAINTENANCE';
    const titleClass = isLead
        ? 'font-headline text-headline-lg-mobile text-on-surface text-balance group-hover:text-primary transition-colors'
        : 'font-headline text-title-md text-on-surface text-balance group-hover:text-primary transition-colors';

    const titleNode = isMaintenance ? (
        <button
            type="button"
            onClick={() => onOpenDetail?.(room)}
            className="text-left cursor-pointer"
        >
            <h3 className={titleClass}>{room.name}</h3>
        </button>
    ) : (
        <h3
            onClick={() => onOpenDetail?.(room)}
            className={`${titleClass} cursor-pointer`}
        >
            {room.name}
        </h3>
    );

    const badgeNode = (
        <RoomAvailabilityBadge room={room} searchIncludesToday={searchIncludesToday} />
    );
    const noteNode = <RoomAvailabilityNote room={room} />;
    const priceNode = <RoomPriceBlock room={room} nights={nights} isLead={isLead} />;
    const actionsNode = (
        <RoomActionButtons
            room={room}
            nights={nights}
            enterTriggeredBtnRef={enterTriggeredBtnRef}
            onOpenDetail={onOpenDetail}
            onBookRoom={onBookRoom}
            onApplySuggestedDates={onApplySuggestedDates}
        />
    );

    if (isLead) {
        return (
            <motion.article
                {...revealProps}
                className="bg-surface border border-hairline rounded-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-card group"
            >
                <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => onOpenDetail?.(room)}
                    className="lg:col-span-7 bg-surface-recessed overflow-hidden text-left cursor-pointer"
                >
                    <RoomPhoto
                        src={room.image}
                        alt={`${room.name} - ${tx('Phòng', 'Room')} ${room.id}`}
                        className="w-full h-full aspect-[16/10] lg:aspect-auto min-h-[260px] lg:min-h-[380px] lg:max-h-[460px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                </button>

                <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                {tx('PHÒNG', 'ROOM')} {room.id} · {room.type}
                            </span>
                            {badgeNode}
                        </div>

                        {titleNode}

                        <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                            {getRoomDescription(room, { compact: true }, locale)}
                        </p>

                        <div className="pt-1">
                            <RoomSpecs room={room} iconSize={18} />
                        </div>

                        {noteNode}
                    </div>

                    <footer className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
                        {priceNode}
                        {actionsNode}
                    </footer>
                </div>
            </motion.article>
        );
    }

    return (
        <motion.article
            {...revealProps}
            className="bg-surface border border-hairline rounded-card overflow-hidden flex flex-col justify-between shadow-card group"
        >
            <div>
                <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => onOpenDetail?.(room)}
                    className="w-full block bg-surface-recessed overflow-hidden text-left cursor-pointer"
                >
                    <RoomPhoto
                        src={room.image}
                        alt={`${room.name} - ${tx('Phòng', 'Room')} ${room.id}`}
                        className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                </button>

                <div className="p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                            {tx('PHÒNG', 'ROOM')} {room.id} · {room.type}
                        </span>
                        {badgeNode}
                    </div>

                    {titleNode}

                    <RoomSpecs room={room} iconSize={16} />

                    {noteNode}
                </div>
            </div>

            <footer className="px-6 py-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3 mt-auto">
                {priceNode}
                {actionsNode}
            </footer>
        </motion.article>
    );
}

export default RoomCard;
