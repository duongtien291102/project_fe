import React, { useEffect, useState } from 'react';
import {
    ArrowRight,
    Bed,
    Buildings,
    CheckCircle,
    Clock,
    Compass,
    QrCode,
    Ruler,
    ShieldCheck,
    Users,
} from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { getRoomDescription } from '../../../utils/roomUtils.js';
import { Button } from '../../../components/ui/index.js';
import { DetailRoomCalendar } from './DetailRoomCalendar.jsx';
import { useI18n } from '../../../i18n/I18nContext.jsx';
import { translateRoomMetaText } from '../../../i18n/domainTranslations.js';

export function RoomDetailPhoto({ src, alt, className = '' }) {
    const { tx } = useI18n();
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);
    }, [src]);

    if (!src || hasError) {
        return (
            <div
                aria-label={alt}
                className={`bg-surface-recessed flex flex-col items-center justify-center gap-2 text-on-surface-subtle p-8 ${className}`}
            >
                <Buildings size={36} weight="regular" aria-hidden="true" />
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
            onError={() => setHasError(true)}
            className={className}
        />
    );
}

export function RoomDetailGalleryAndSpecs({
    room,
    headingRef,
    statusBadge,
    maxGuests,
    amenities,
    addonsPreview,
    checkIn,
    checkOut,
    nights,
    todayIso,
    onSelectRange,
    onAvailabilityChange,
}) {
    const { locale, tx } = useI18n();
    return (
        <div className="lg:col-span-7 flex flex-col gap-8">
            {/* Hero Photo */}
            <div className="bg-surface border border-hairline rounded-card overflow-hidden shadow-card">
                <RoomDetailPhoto
                    src={room.image}
                    alt={`${room.name} - ${tx('Phòng', 'Room')} ${room.id}`}
                    className="w-full aspect-[16/10] object-cover"
                />
            </div>

            {/* Room Identity & Description */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle tabular-nums">
                        {tx('PHÒNG', 'ROOM')} {room.id} · {room.type}
                    </span>
                    {statusBadge}
                </div>

                <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance pb-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 rounded-[4px]"
                >
                    {room.name}
                </h1>

                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    {getRoomDescription(room, {}, locale)}
                </p>

                {/* 4 Architectural Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-hairline">
                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Bed size={15} weight="regular" aria-hidden="true" />
                            {tx('Giường', 'Beds')}
                        </span>
                        <span className="font-label text-body-sm font-medium text-on-surface">
                            {translateRoomMetaText(room.beds || '1 Giường King', locale)}
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Ruler size={15} weight="regular" aria-hidden="true" />
                            {tx('Diện tích', 'Area')}
                        </span>
                        <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                            {room.size || '42 m²'}
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Users size={15} weight="regular" aria-hidden="true" />
                            {tx('Sức chứa', 'Capacity')}
                        </span>
                        <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                            {tx(`Tối đa ${maxGuests} khách`, `Up to ${maxGuests} guests`)}
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Compass size={15} weight="regular" aria-hidden="true" />
                            {tx('Hướng nhìn', 'View')}
                        </span>
                        <span className="font-label text-body-sm font-medium text-on-surface">
                            {translateRoomMetaText(room.view || 'Hướng biển', locale)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Amenities & Privileges */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-md text-on-surface">
                        {tx('Tiện nghi & Đặc quyền lưu trú', 'Amenities & Privileges')}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        {tx(
                            `Trang bị tiêu chuẩn 5 sao đi kèm trong suốt thời gian nghỉ dưỡng tại Phòng ${room.id}.`,
                            `Five-star standard amenities included throughout your stay in Room ${room.id}.`
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {amenities.map(({ Icon, label }, idx) => (
                        <div
                            key={idx}
                            className="flex items-center gap-3 px-4 py-3 rounded-control bg-canvas border border-hairline"
                        >
                            <Icon size={18} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                            <span className="font-body text-body-sm text-on-surface">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Optional Add-on Services Preview */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-md text-on-surface">
                        {tx('Dịch vụ nâng cao tùy chọn', 'Optional Add-on Services')}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        {tx(
                            'Quý khách có thể chọn thêm các dịch vụ này ở bước xác nhận đặt phòng tiếp theo.',
                            'You can select these add-ons in the next booking confirmation step.'
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {addonsPreview.map(({ Icon, name, priceLabel }) => (
                        <div
                            key={name}
                            className="p-4 rounded-control bg-surface-recessed/70 border border-hairline flex flex-col gap-2"
                        >
                            <Icon size={20} weight="regular" className="text-primary" aria-hidden="true" />
                            <span className="font-label text-label-md font-semibold text-on-surface">
                                {name}
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                                {priceLabel}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Live Availability Calendar */}
            <div className="bg-surface border border-hairline rounded-card p-4 sm:p-6 md:p-8 shadow-card flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-md text-on-surface">
                        {tx('Lịch trống trực tiếp theo tháng', 'Live Monthly Availability')}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        {tx(
                            'Chọn trực tiếp ngày nhận và ngày trả phòng trên lịch để kiểm tra tình trạng phòng thực tế từ máy chủ.',
                            'Select your check-in and check-out dates directly on the calendar to inspect live server availability.'
                        )}
                    </p>
                </div>

                <DetailRoomCalendar
                    roomId={room.id}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    nights={nights}
                    minDate={todayIso}
                    onSelectRange={onSelectRange}
                    onAvailabilityChange={onAvailabilityChange}
                />
            </div>

            {/* Stay Policies */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-4">
                <h2 className="font-headline text-title-md text-on-surface">
                    {tx('Quy định lưu trú & Thanh toán', 'Stay & Payment Policies')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-sm text-on-surface-muted">
                    <div className="flex items-start gap-2.5">
                        <Clock size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx('Nhận phòng từ ', 'Check-in from ')}
                            <strong className="font-mono text-on-surface">14:00</strong>
                            {tx(' · Trả phòng trước ', ' · Check-out before ')}
                            <strong className="font-mono text-on-surface">12:00</strong>.
                        </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <ShieldCheck size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx(
                                'Định danh CCCD gắn chip / Hộ chiếu hợp lệ khi hoàn tất nhận phòng.',
                                'Valid chip-ID (CCCD) or Passport required at check-in.'
                            )}
                        </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx(
                                'Giá phòng đã bao gồm thuế VAT và phí phục vụ tiêu chuẩn 5 sao.',
                                'Rates include VAT and 5-star service charges.'
                            )}
                        </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <QrCode size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                            {tx(
                                'Hỗ trợ giữ chỗ tức thời và thanh toán VietQR NAPAS 24/7.',
                                'Instant room holds and 24/7 VietQR NAPAS payments supported.'
                            )}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function RoomDetailRelatedRooms({
    relatedRooms,
    renderStatusBadge,
    onBack,
    onSelectOtherRoom,
}) {
    const { tx } = useI18n();
    if (!relatedRooms || relatedRooms.length === 0) return null;

    return (
        <div className="pt-8 border-t border-hairline flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h2 className="font-headline text-title-md text-on-surface">
                        {tx('Khám phá thêm hạng phòng khác', 'Explore Other Rooms')}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                        {tx(
                            'So sánh không gian và mức giá trước khi quyết định đặt phòng.',
                            'Compare layouts and nightly rates before booking.'
                        )}
                    </p>
                </div>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onBack?.('#rooms')}
                >
                    {tx('Xem tất cả', 'View all')}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedRooms.map((item) => (
                    <article
                        key={item.id}
                        className="bg-surface border border-hairline rounded-card overflow-hidden flex flex-col justify-between shadow-card group"
                    >
                        <div>
                            <button
                                type="button"
                                tabIndex={-1}
                                aria-hidden="true"
                                onClick={() => onSelectOtherRoom?.(item)}
                                className="w-full block bg-surface-recessed overflow-hidden text-left cursor-pointer"
                            >
                                <RoomDetailPhoto
                                    src={item.image}
                                    alt={`${item.name} - ${tx('Phòng', 'Room')} ${item.id}`}
                                    className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                />
                            </button>
                            <div className="p-5 flex flex-col gap-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                        {tx('PHÒNG', 'ROOM')} {item.id} · {item.type}
                                    </span>
                                    {renderStatusBadge(item)}
                                </div>
                                <h3
                                    onClick={() => onSelectOtherRoom?.(item)}
                                    className="font-headline text-title-md text-on-surface group-hover:text-primary transition-colors cursor-pointer"
                                >
                                    {item.name}
                                </h3>
                            </div>
                        </div>

                        <footer className="px-5 py-4 border-t border-hairline flex items-center justify-between gap-3">
                            <div>
                                <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                    {formatVND(item.price)}
                                </span>
                                <span className="font-body text-body-sm text-on-surface-subtle">
                                    {' '}{tx('/ đêm', '/ night')}
                                </span>
                            </div>
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label={tx(`Xem chi tiết ${item.name}`, `View details for ${item.name}`)}
                                rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                                onClick={() => onSelectOtherRoom?.(item)}
                            >
                                {tx('Xem chi tiết', 'Details')}
                            </Button>
                        </footer>
                    </article>
                ))}
            </div>
        </div>
    );
}
