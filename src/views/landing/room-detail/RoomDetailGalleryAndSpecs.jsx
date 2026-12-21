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

export function RoomDetailPhoto({ src, alt, className = '' }) {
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
                    Ảnh kiến trúc phòng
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
    return (
        <div className="lg:col-span-7 flex flex-col gap-8">
            {/* Hero Photo */}
            <div className="bg-surface border border-hairline rounded-card overflow-hidden shadow-card">
                <RoomDetailPhoto
                    src={room.image}
                    alt={`${room.name} - Phòng ${room.id}`}
                    className="w-full aspect-[16/10] object-cover"
                />
            </div>

            {/* Room Identity & Description */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle tabular-nums">
                        PHÒNG {room.id} · {room.type}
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
                    {getRoomDescription(room)}
                </p>

                {/* 4 Architectural Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-hairline">
                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Bed size={15} weight="regular" aria-hidden="true" />
                            Giường
                        </span>
                        <span className="font-label text-body-sm font-medium text-on-surface">
                            {room.beds || '1 Giường King'}
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Ruler size={15} weight="regular" aria-hidden="true" />
                            Diện tích
                        </span>
                        <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                            {room.size || '42 m²'}
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Users size={15} weight="regular" aria-hidden="true" />
                            Sức chứa
                        </span>
                        <span className="font-mono text-body-sm font-medium text-on-surface tabular-nums">
                            Tối đa {maxGuests} khách
                        </span>
                    </div>

                    <div className="bg-canvas border border-hairline rounded-control p-3.5 flex flex-col gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-mono-xs uppercase text-on-surface-subtle">
                            <Compass size={15} weight="regular" aria-hidden="true" />
                            Hướng nhìn
                        </span>
                        <span className="font-label text-body-sm font-medium text-on-surface">
                            {room.view || 'Hướng biển'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Amenities & Privileges */}
            <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-md text-on-surface">
                        Tiện nghi &amp; Đặc quyền lưu trú
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        Trang bị tiêu chuẩn 5 sao đi kèm trong suốt thời gian nghỉ dưỡng tại Phòng {room.id}.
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
                        Dịch vụ nâng cao tùy chọn
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        Quý khách có thể chọn thêm các dịch vụ này ở bước xác nhận đặt phòng tiếp theo.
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
                        Lịch trống trực tiếp theo tháng
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                        Chọn trực tiếp ngày nhận và ngày trả phòng trên lịch để kiểm tra tình trạng phòng thực tế từ máy chủ.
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
                    Quy định lưu trú &amp; Thanh toán
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-sm text-on-surface-muted">
                    <div className="flex items-start gap-2.5">
                        <Clock size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Nhận phòng từ <strong className="font-mono text-on-surface">14:00</strong> · Trả phòng trước <strong className="font-mono text-on-surface">12:00</strong>.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <ShieldCheck size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Định danh CCCD gắn chip / Hộ chiếu hợp lệ khi hoàn tất nhận phòng.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <CheckCircle size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Giá phòng đã bao gồm thuế VAT và phí phục vụ tiêu chuẩn 5 sao.</span>
                    </div>
                    <div className="flex items-start gap-2.5">
                        <QrCode size={18} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>Hỗ trợ giữ chỗ tức thời và thanh toán VietQR NAPAS 24/7.</span>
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
    if (!relatedRooms || relatedRooms.length === 0) return null;

    return (
        <div className="pt-8 border-t border-hairline flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h2 className="font-headline text-title-md text-on-surface">
                        Khám phá thêm hạng phòng khác
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                        So sánh không gian và mức giá trước khi quyết định đặt phòng.
                    </p>
                </div>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onBack?.('#rooms')}
                >
                    Xem tất cả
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
                                    alt={`${item.name} - Phòng ${item.id}`}
                                    className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                />
                            </button>
                            <div className="p-5 flex flex-col gap-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-mono-xs uppercase tracking-[0.08em] text-on-surface-subtle tabular-nums">
                                        PHÒNG {item.id} · {item.type}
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
                                    {' '}/ đêm
                                </span>
                            </div>
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label={`Xem chi tiết ${item.name}`}
                                rightIcon={<ArrowRight size={15} weight="regular" aria-hidden="true" />}
                                onClick={() => onSelectOtherRoom?.(item)}
                            >
                                Xem chi tiết
                            </Button>
                        </footer>
                    </article>
                ))}
            </div>
        </div>
    );
}
