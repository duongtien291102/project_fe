/**
 * ============================================================================
 * VIEW: RoomDetailView
 * ============================================================================
 * Trang chi tiết phòng nghỉ: hiển thị đầy đủ thông tin kiến trúc, tiện nghi,
 * dịch vụ đi kèm, lịch trống trực tiếp theo tháng và dự toán chi phí trước khi
 * khách bấm "Bắt đầu đặt phòng".
 */

import React, { useEffect, useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
    ArrowLeft,
    ArrowRight,
    Bathtub,
    Bed,
    Buildings,
    CalendarBlank,
    CalendarCheck,
    CarProfile,
    CheckCircle,
    Clock,
    Compass,
    FlowerLotus,
    ForkKnife,
    IdentificationCard,
    LockSimple,
    QrCode,
    Ruler,
    ShieldCheck,
    Sparkle,
    SwimmingPool,
    Television,
    Users,
    WarningCircle,
    WifiHigh,
    Wind,
} from '@phosphor-icons/react';
import { ADDON_PRICES } from '../../models/BookingModel.js';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    EmptyState,
    RoomAvailabilityCalendar,
    RoomCardSkeleton,
    StatusPill,
} from '../../components/ui/index.js';

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };
const AVAILABILITY_STATES = new Set(['AVAILABLE', 'HELD', 'BOOKED', 'MAINTENANCE']);

function pad2(num) {
    return String(num).padStart(2, '0');
}

function getLocalTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseIsoYmd(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() + 1 !== month ||
        check.getUTCDate() !== day
    ) {
        return null;
    }
    return { year, month, day };
}

function addDaysIso(isoStr, days) {
    const parsed = parseIsoYmd(isoStr);
    if (!parsed) return '';
    const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function daysBetweenIso(checkIn, checkOut) {
    const a = parseIsoYmd(checkIn);
    const b = parseIsoYmd(checkOut);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.year, a.month - 1, a.day);
    const utcB = Date.UTC(b.year, b.month - 1, b.day);
    return Math.round((utcB - utcA) / 86400000);
}

function resolveAvailabilityState(room) {
    if (room?.availabilityState && AVAILABILITY_STATES.has(room.availabilityState)) {
        return room.availabilityState;
    }
    if (room?.status === 'Bảo trì') return 'MAINTENANCE';
    if (room?.status === 'Trống') return 'AVAILABLE';
    return 'BOOKED';
}

function getRoomDescription(room) {
    if (room?.description) return room.description;
    if (room?.desc) return room.desc;
    if (room?.type === 'Villa') {
        return 'Biệt thự nghỉ dưỡng biệt lập với hồ bơi riêng, sân hiên gỗ tự nhiên hướng thẳng ra vịnh biển và không gian phòng khách mở đón trọn ánh sáng ban mai.';
    }
    if (room?.type === 'Suite') {
        return 'Không gian Suite rộng thoáng với khu vực tiếp khách riêng biệt, ban công toàn cảnh và vật liệu đá tự nhiên cao cấp đạt chuẩn 5 sao.';
    }
    if (room?.type === 'Superior') {
        return 'Phòng Superior cân bằng hoàn hảo giữa thiết kế tối giản hiện đại, ban công thoáng đãng và trải nghiệm nghỉ dưỡng yên tĩnh tuyệt đối.';
    }
    return 'Không gian lưu trú tiêu chuẩn 5 sao với vật liệu tự nhiên, hệ thống cách âm tiêu chuẩn quốc tế và đầy đủ tiện nghi nghỉ dưỡng.';
}

function getRoomAmenities(room) {
    const base = [
        { Icon: WifiHigh, label: 'Wi-Fi tốc độ cao riêng biệt' },
        { Icon: Wind, label: 'Điều hòa trung tâm 2 chiều' },
        { Icon: Television, label: 'Smart TV 55" & âm thanh Hi-Fi' },
        { Icon: Bathtub, label: 'Phòng tắm đá tự nhiên & bồn tắm' },
        { Icon: IdentificationCard, label: 'Định danh CCCD điện tử không chờ' },
        { Icon: QrCode, label: 'Thanh toán VietQR NAPAS 0% phụ phí' },
    ];

    if (room?.type === 'Villa') {
        return [
            { Icon: SwimmingPool, label: 'Hồ bơi vô cực riêng & sân hiên gỗ' },
            { Icon: Sparkle, label: 'Quản gia riêng phục vụ 24/7' },
            ...base,
        ];
    }
    if (room?.type === 'Suite') {
        return [
            { Icon: Sparkle, label: 'Phòng khách riêng & bàn làm việc' },
            ...base,
        ];
    }
    return base;
}

function RoomDetailPhoto({ src, alt, className = '' }) {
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

export default function RoomDetailView({
    room,
    roomId,
    otherRooms = [],
    searchParams = null,
    isLoading = false,
    onBack,
    onSelectOtherRoom,
    onStartBooking,
}) {
    const shouldReduceMotion = useReducedMotion();
    const formId = useId();
    const todayIso = getLocalTodayIso();
    const tomorrowIso = addDaysIso(todayIso, 1);

    const [checkIn, setCheckIn] = useState(searchParams?.checkIn || todayIso);
    const [checkOut, setCheckOut] = useState(searchParams?.checkOut || tomorrowIso);
    const [guests, setGuests] = useState(() => {
        const requested = Number(searchParams?.guests) || 2;
        const cap = Number(room?.maxGuests) || 2;
        return String(Math.min(Math.max(1, requested), cap));
    });
    const [rangeConflicts, setRangeConflicts] = useState([]);

    // Sync local date/guest selectors when switching room or updating searchParams
    useEffect(() => {
        const nextIn = searchParams?.checkIn || todayIso;
        const nextOut = searchParams?.checkOut || addDaysIso(nextIn, 1);
        setCheckIn(nextIn);
        setCheckOut(nextOut);
        setRangeConflicts([]);
    }, [room?.id, searchParams?.checkIn, searchParams?.checkOut, todayIso]);

    useEffect(() => {
        const requested = Number(searchParams?.guests) || 2;
        const cap = Number(room?.maxGuests) || 2;
        setGuests(String(Math.min(Math.max(1, requested), cap)));
    }, [room?.id, room?.maxGuests, searchParams?.guests]);

    const maxGuests = Math.max(1, Number(room?.maxGuests) || 2);
    const requestedGuests = Number(searchParams?.guests) || 0;
    const isGuestCountCapped = requestedGuests > maxGuests;

    const rawNights = daysBetweenIso(checkIn, checkOut);
    const isDateRangeValid = Boolean(
        parseIsoYmd(checkIn) &&
        parseIsoYmd(checkOut) &&
        checkIn >= todayIso &&
        rawNights > 0
    );
    const nights = Math.max(1, rawNights || 1);

    const availabilityState = resolveAvailabilityState(room);
    const isMaintenance = availabilityState === 'MAINTENANCE';
    const hasConflicts = rangeConflicts.length > 0;

    const nightlyPrice = Number(room?.price) || 0;
    const estimatedTotal = nightlyPrice * nights;

    const amenities = useMemo(() => getRoomAmenities(room), [room]);
    const addonsPreview = useMemo(
        () => [
            {
                Icon: ForkKnife,
                name: 'Buffet Sáng Michelin',
                priceLabel: `${formatVND(ADDON_PRICES['Buffet Sáng Michelin'])} / đêm`,
            },
            {
                Icon: CarProfile,
                name: 'Đưa Đón Sân Bay',
                priceLabel: `${formatVND(ADDON_PRICES['Đưa Đón Sân Bay'])} / lượt`,
            },
            {
                Icon: FlowerLotus,
                name: 'Lotus Spa',
                priceLabel: `${formatVND(ADDON_PRICES['Lotus Spa'])} / gói`,
            },
        ],
        []
    );

    const relatedRooms = useMemo(() => {
        if (!Array.isArray(otherRooms)) return [];
        return otherRooms
            .filter((r) => String(r.id) !== String(room?.id || roomId))
            .slice(0, 3);
    }, [otherRooms, room?.id, roomId]);

    const handleCheckInChange = (nextVal) => {
        setCheckIn(nextVal);
        if (nextVal && (!checkOut || checkOut <= nextVal)) {
            setCheckOut(addDaysIso(nextVal, 1));
        }
    };

    const handleCalendarRangeSelect = ({ checkIn: calIn, checkOut: calOut }) => {
        if (calIn) setCheckIn(calIn);
        if (calOut) setCheckOut(calOut);
    };

    const handleApplyNextAvailable = () => {
        if (!room?.nextAvailableDate) return;
        const nextIn = room.nextAvailableDate;
        const nextOut = addDaysIso(nextIn, nights);
        setCheckIn(nextIn);
        if (nextOut) setCheckOut(nextOut);
    };

    const renderStatusBadge = (targetRoom) => {
        const state = resolveAvailabilityState(targetRoom);
        if (state === 'AVAILABLE') return <StatusPill tone="available" label="Còn trống" />;
        if (state === 'HELD') return <StatusPill tone="pending" label="Đang giữ chỗ" />;
        if (state === 'MAINTENANCE') return <StatusPill tone="neutral" label="Bảo trì" />;
        return <StatusPill tone="occupied" label="Đã kín ngày đã chọn" />;
    };

    if (isLoading && !room) {
        return (
            <section className="py-10 md:py-14 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-6">
                    <div className="h-10 w-48 rounded-control bg-surface-recessed animate-pulse" />
                    <RoomCardSkeleton featured />
                </div>
            </section>
        );
    }

    if (!room) {
        return (
            <section className="py-12 md:py-16 bg-canvas">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                    <EmptyState
                        icon={Bed}
                        title="Không tìm thấy thông tin phòng"
                        description={`Phòng ${roomId || ''} không tồn tại hoặc dữ liệu đang được đồng bộ lại.`}
                        actionLabel="Quay lại danh sách phòng"
                        onAction={() => onBack?.('#rooms')}
                    />
                </div>
            </section>
        );
    }

    const canStartBooking = !isMaintenance && isDateRangeValid && !hasConflicts;

    const motionProps = shouldReduceMotion
        ? {}
        : {
              initial: { opacity: 0, y: 12 },
              animate: { opacity: 1, y: 0 },
              transition: SPRING,
          };

    return (
        <section aria-label={`Chi tiết phòng ${room.name}`} className="py-8 md:py-12 bg-canvas">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 flex flex-col gap-8">
                {/* Top Back & Breadcrumb Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
                    <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<ArrowLeft size={18} weight="regular" aria-hidden="true" />}
                        onClick={() => onBack?.('#rooms')}
                    >
                        Quay lại danh sách phòng
                    </Button>

                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-mono-xs text-on-surface-subtle">
                        <button
                            type="button"
                            onClick={() => onBack?.('#home')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            Trang chủ
                        </button>
                        <span>/</span>
                        <button
                            type="button"
                            onClick={() => onBack?.('#rooms')}
                            className="hover:text-on-surface transition-colors cursor-pointer"
                        >
                            Phòng nghỉ
                        </button>
                        <span>/</span>
                        <span className="text-on-surface font-semibold tabular-nums">
                            Phòng {room.id}
                        </span>
                    </nav>
                </div>

                {/* Main 12-Column Detail Layout */}
                <motion.div {...motionProps} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column (7 cols): Photo, Specs, Amenities, Addons, Calendar, Policy */}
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
                                {renderStatusBadge(room)}
                            </div>

                            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance pb-1">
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
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-8 shadow-card flex flex-col gap-4">
                            <div className="flex flex-col gap-1">
                                <h2 className="font-headline text-title-md text-on-surface">
                                    Lịch trống trực tiếp theo tháng
                                </h2>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                    Chọn trực tiếp ngày nhận và ngày trả phòng trên lịch để kiểm tra tình trạng phòng thực tế từ máy chủ.
                                </p>
                            </div>

                            <RoomAvailabilityCalendar
                                roomId={room.id}
                                checkIn={checkIn}
                                checkOut={checkOut}
                                minDate={todayIso}
                                onSelectRange={handleCalendarRangeSelect}
                                onRangeConflictChange={setRangeConflicts}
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

                    {/* Right Column (5 cols): Sticky Booking Summary Card */}
                    <aside className="lg:col-span-5 lg:sticky lg:top-[88px]">
                        <div className="bg-surface border border-hairline rounded-card p-6 md:p-7 shadow-card flex flex-col gap-5">
                            {/* Price Header */}
                            <div className="flex items-start justify-between gap-3 pb-4 border-b border-hairline">
                                <div>
                                    <div className="flex items-baseline gap-1.5">
                                        <span className="font-mono text-title-md font-semibold text-on-surface tabular-nums">
                                            {formatVND(nightlyPrice)}
                                        </span>
                                        <span className="font-body text-body-sm text-on-surface-subtle">
                                            / đêm
                                        </span>
                                    </div>
                                    <p className="font-mono text-mono-xs text-on-surface-subtle mt-1 tabular-nums">
                                        PHÒNG {room.id} · {room.type}
                                    </p>
                                </div>
                                {renderStatusBadge(room)}
                            </div>

                            {/* Date & Guest Controls */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor={`${formId}-checkin`}
                                        className="font-label text-label-md text-on-surface-muted"
                                    >
                                        Ngày nhận phòng
                                    </label>
                                    <input
                                        id={`${formId}-checkin`}
                                        type="date"
                                        min={todayIso}
                                        value={checkIn}
                                        onChange={(e) => handleCheckInChange(e.target.value)}
                                        className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor={`${formId}-checkout`}
                                        className="font-label text-label-md text-on-surface-muted"
                                    >
                                        Ngày trả phòng
                                    </label>
                                    <input
                                        id={`${formId}-checkout`}
                                        type="date"
                                        min={checkIn ? addDaysIso(checkIn, 1) : tomorrowIso}
                                        value={checkOut}
                                        onChange={(e) => setCheckOut(e.target.value)}
                                        className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-mono text-mono-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor={`${formId}-guests`}
                                    className="font-label text-label-md text-on-surface-muted"
                                >
                                    Số lượng khách
                                </label>
                                <select
                                    id={`${formId}-guests`}
                                    value={guests}
                                    onChange={(e) => setGuests(e.target.value)}
                                    className="min-h-[44px] px-3 rounded-control bg-surface border border-hairline font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                >
                                    {Array.from({ length: maxGuests }, (_, idx) => idx + 1).map((num) => (
                                        <option key={num} value={String(num)}>
                                            {num} khách (Tối đa {maxGuests} khách)
                                        </option>
                                    ))}
                                </select>
                                {isGuestCountCapped && (
                                    <p className="font-body text-[12px] leading-[16px] text-on-surface-subtle">
                                        Phòng này phục vụ tối đa {maxGuests} khách; hệ thống đã điều chỉnh phù hợp.
                                    </p>
                                )}
                            </div>

                            {/* Contextual Warnings */}
                            {isMaintenance && (
                                <div className="bg-surface-recessed border border-hairline rounded-control px-3.5 py-3 flex items-start gap-2.5 text-on-surface-muted font-body text-body-sm">
                                    <LockSimple size={18} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Phòng hiện đang trong thời gian bảo trì định kỳ, chưa thể nhận đặt phòng.</span>
                                </div>
                            )}

                            {!isMaintenance && !isDateRangeValid && (
                                <div className="bg-status-occupied-bg/70 text-status-occupied-text rounded-control px-3.5 py-3 flex items-start gap-2.5 font-body text-body-sm">
                                    <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Vui lòng chọn ngày nhận phòng từ hôm nay trở đi và ngày trả phòng sau ngày nhận.</span>
                                </div>
                            )}

                            {!isMaintenance && isDateRangeValid && hasConflicts && (
                                <div className="bg-status-occupied-bg/70 text-status-occupied-text rounded-control px-3.5 py-3 flex flex-col gap-2 font-body text-body-sm">
                                    <div className="flex items-start gap-2">
                                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                        <span>
                                            Khoảng ngày đã chọn trùng với lịch đã đặt hoặc đang giữ chỗ ({rangeConflicts.slice(0, 3).join(', ')}
                                            {rangeConflicts.length > 3 ? '...' : ''}). Vui lòng chọn khoảng ngày trống trên lịch.
                                        </span>
                                    </div>
                                    {room?.nextAvailableDate && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            leftIcon={<CalendarCheck size={15} weight="regular" aria-hidden="true" />}
                                            onClick={handleApplyNextAvailable}
                                            className="self-start"
                                        >
                                            Chọn ngày trống gần nhất ({room.nextAvailableDate})
                                        </Button>
                                    )}
                                </div>
                            )}

                            {!isMaintenance && isDateRangeValid && !hasConflicts && availabilityState === 'HELD' && (
                                <div className="bg-status-pending-bg/70 text-status-pending-text rounded-control px-3.5 py-3 flex items-start gap-2.5 font-body text-body-sm">
                                    <Clock size={18} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>Phòng đang có đơn chờ thanh toán VietQR ngắn hạn. Bạn có thể chọn ngày trống trên lịch bên trái.</span>
                                </div>
                            )}

                            {/* Cost Breakdown */}
                            <div className="bg-canvas border border-hairline rounded-control p-4 flex flex-col gap-2.5">
                                <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                                    <span className="font-mono tabular-nums">
                                        {`${formatVND(nightlyPrice)} × ${nights} đêm`}
                                    </span>
                                    <span className="font-mono font-medium text-on-surface tabular-nums">
                                        {formatVND(estimatedTotal)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3 font-body text-body-sm text-on-surface-muted">
                                    <span>Thuế &amp; phí dịch vụ</span>
                                    <span className="text-primary font-medium">Đã bao gồm</span>
                                </div>
                                <div className="pt-2.5 border-t border-hairline flex items-center justify-between gap-3">
                                    <span className="font-label text-label-md font-semibold text-on-surface">
                                        Tổng dự kiến ({nights} đêm)
                                    </span>
                                    <span className="font-mono text-title-md font-semibold text-primary tabular-nums">
                                        {formatVND(estimatedTotal)}
                                    </span>
                                </div>
                            </div>

                            {/* Primary CTA */}
                            <Button
                                variant="primary"
                                size="lg"
                                fullWidth
                                disabled={!canStartBooking}
                                rightIcon={<ArrowRight size={18} weight="bold" aria-hidden="true" />}
                                onClick={() =>
                                    onStartBooking?.(room, {
                                        checkIn,
                                        checkOut,
                                        guests,
                                    })
                                }
                            >
                                Bắt đầu đặt phòng
                            </Button>

                            <p className="font-body text-[12px] leading-[18px] text-on-surface-subtle text-center">
                                Chưa trừ tiền ở bước này — bước tiếp theo xác nhận thông tin CCCD, dịch vụ đi kèm và thanh toán.
                            </p>
                        </div>
                    </aside>
                </motion.div>

                {/* Related Rooms Section */}
                {relatedRooms.length > 0 && (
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
                                            <button
                                                type="button"
                                                onClick={() => onSelectOtherRoom?.(item)}
                                                className="text-left cursor-pointer"
                                            >
                                                <h3 className="font-headline text-title-md text-on-surface group-hover:text-primary transition-colors">
                                                    {item.name}
                                                </h3>
                                            </button>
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
                )}
            </div>
        </section>
    );
}
