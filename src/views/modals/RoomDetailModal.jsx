/**
 * ============================================================================
 * MODAL: RoomDetailModal
 * ============================================================================
 * Hộp thoại hiển thị chi tiết phòng nghỉ 5 sao, thông số kiến trúc,
 * tiện nghi, lịch trống trực tiếp theo phòng và chính sách đặt cọc VietQR.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowRight,
    Bathtub,
    Bed,
    Bell,
    Buildings,
    CalendarBlank,
    CalendarCheck,
    CheckCircle,
    Clock,
    Compass,
    LockSimple,
    Ruler,
    ShieldCheck,
    Snowflake,
    Star,
    SunHorizon,
    Television,
    Users,
    Vault,
    WifiHigh,
    Wine,
} from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    ModalShell,
    RoomAvailabilityCalendar,
    StatusPill,
} from '../../components/ui/index.js';

const AVAILABILITY_STATES = new Set([
    'AVAILABLE',
    'HELD',
    'BOOKED',
    'OCCUPIED',
    'CLEANING',
    'MAINTENANCE',
]);

const STANDARD_AMENITIES = [
    { Icon: WifiHigh, label: 'Wi-Fi tốc độ cao' },
    { Icon: Television, label: 'TV 4K Smart' },
    { Icon: Wine, label: 'Minibar cao cấp' },
    { Icon: Bathtub, label: 'Bồn tắm đá cẩm thạch' },
    { Icon: Snowflake, label: 'Điều hòa trung tâm' },
    { Icon: Bell, label: 'Phục vụ phòng 24/7' },
    { Icon: Vault, label: 'Két sắt điện tử' },
    { Icon: SunHorizon, label: 'Ban công riêng' },
];

const POLICY_ITEMS = [
    'Nhận phòng từ 14:00 · Trả phòng trước 12:00.',
    'Linh hoạt không cần đặt cọc (giữ phòng đến 18:00), hoặc cọc 50% / thanh toán 100% qua VietQR (giữ chỗ ưu tiên 10 phút).',
    'Hỗ trợ hủy miễn phí trước 24 giờ so với ngày nhận phòng.',
];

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
    const start = parseIsoYmd(checkIn);
    const end = parseIsoYmd(checkOut);
    if (!start || !end) return 1;
    const utcStart = Date.UTC(start.year, start.month - 1, start.day);
    const utcEnd = Date.UTC(end.year, end.month - 1, end.day);
    return Math.max(1, Math.round((utcEnd - utcStart) / 86400000));
}

function resolveAvailabilityState(room) {
    if (room?.availabilityState && AVAILABILITY_STATES.has(room.availabilityState)) {
        return room.availabilityState;
    }
    if (room?.status === 'Bảo trì') return 'MAINTENANCE';
    if (room?.status === 'Đang dọn') return 'CLEANING';
    if (room?.status === 'Đang thuê') return 'OCCUPIED';
    if (room?.status === 'Đã đặt') return 'BOOKED';
    if (room?.status === 'Trống') return 'AVAILABLE';
    return 'BOOKED';
}

function getRoomDescription(room) {
    if (room?.description) return room.description;
    if (room?.desc) return room.desc;
    if (room?.type === 'Villa') {
        return 'Biệt thự hồ bơi riêng với sân hiên đá tự nhiên, nội thất gỗ óc chó và phòng khách mở hướng thẳng ra vịnh biển.';
    }
    if (room?.type === 'Suite') {
        return 'Không gian phòng Suite rộng thoáng đón ánh sáng tự nhiên cùng phòng tiếp khách riêng biệt và ban công nhìn toàn cảnh.';
    }
    return 'Không gian nghỉ dưỡng tối giản vật liệu tự nhiên, cách âm chuẩn 5 sao và đầy đủ tiện nghi lưu trú cao cấp.';
}

function renderAvailabilityBadge(state, room, searchIncludesToday) {
    if (state === 'AVAILABLE') {
        return <StatusPill tone="available" label="Còn trống" />;
    }
    if (state === 'HELD') {
        return <StatusPill tone="pending" label="Đang giữ chỗ" />;
    }
    if (state === 'OCCUPIED') {
        return <StatusPill tone="occupied" label="Đang thuê" />;
    }
    if (state === 'CLEANING') {
        return <StatusPill tone="info" label="Đang dọn" />;
    }
    if (state === 'MAINTENANCE') {
        return <StatusPill tone="neutral" label="Bảo trì" />;
    }
    if (searchIncludesToday && room?.status === 'Đã đặt') {
        return <StatusPill tone="pending" label="Đã đặt" />;
    }
    return <StatusPill tone="occupied" label="Đã kín ngày này" />;
}

function renderAvailabilityBanner(state, room) {
    if (state === 'AVAILABLE') return null;

    if (state === 'HELD') {
        return (
            <div className="bg-status-pending-bg/75 text-status-pending-text border border-status-pending-dot/25 rounded-control px-3.5 py-2.5 font-body text-body-sm flex items-start gap-2.5">
                <Clock size={17} weight="fill" className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                    Phòng hiện có khách đang giữ chỗ tạm thời chờ thanh toán VietQR trong 10 phút.
                    Bạn có thể chọn khoảng ngày khác trên lịch bên cạnh.
                </span>
            </div>
        );
    }

    if (state === 'OCCUPIED') {
        return (
            <div className="bg-status-occupied-bg/65 text-status-occupied-text border border-status-occupied-dot/20 rounded-control px-3.5 py-2.5 font-body text-body-sm flex items-start gap-2.5">
                <Bed size={17} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                    Phòng hiện đang có khách lưu trú
                    {room?.nextAvailableDate ? (
                        <>
                            {' · Có thể nhận phòng lại từ '}
                            <span className="font-mono font-semibold tabular-nums">
                                {room.nextAvailableDate}
                            </span>
                        </>
                    ) : null}
                </span>
            </div>
        );
    }

    if (state === 'CLEANING') {
        return (
            <div className="bg-status-info-bg/75 text-status-info-text border border-status-info-dot/20 rounded-control px-3.5 py-2.5 font-body text-body-sm flex items-start gap-2.5">
                <Clock size={17} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                    Bộ phận buồng phòng đang dọn dẹp vệ sinh
                    {room?.nextAvailableDate ? (
                        <>
                            {' · Sẵn sàng lại từ '}
                            <span className="font-mono font-semibold tabular-nums">
                                {room.nextAvailableDate}
                            </span>
                        </>
                    ) : null}
                </span>
            </div>
        );
    }

    if (state === 'MAINTENANCE') {
        return (
            <div className="bg-surface-recessed text-on-surface-muted border border-hairline rounded-control px-3.5 py-2.5 font-body text-body-sm flex items-start gap-2.5">
                <LockSimple size={17} weight="regular" className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>Phòng hiện đang bảo trì nâng cấp, tạm ngưng tiếp nhận đặt phòng mới.</span>
            </div>
        );
    }

    return (
        <div className="bg-surface-recessed text-on-surface-muted border border-hairline rounded-control px-3.5 py-2.5 font-body text-body-sm flex items-start gap-2.5">
            <CalendarCheck size={17} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
                Phòng đã kín trong khoảng ngày đang tìm
                {room?.nextAvailableDate ? (
                    <>
                        {' · Trống lại từ '}
                        <span className="font-mono font-semibold text-on-surface tabular-nums">
                            {room.nextAvailableDate}
                        </span>
                    </>
                ) : (
                    ' · Vui lòng chọn khoảng ngày trống trên lịch.'
                )}
            </span>
        </div>
    );
}

/**
 * Hiển thị hộp thoại chi tiết phòng nghỉ với ảnh lớn, thông số kiến trúc,
 * tiện nghi 5 sao, lịch trống trực tiếp theo phòng và nút điều hướng đặt phòng.
 */
export default function RoomDetailModal({
    isOpen = true,
    room,
    rooms = [],
    availabilityRooms = [],
    searchParams = null,
    onBookRoom,
    onApplySuggestedDates,
    onClose,
}) {
    const liveRoom = useMemo(() => {
        if (!room?.id) return room || null;
        return (
            availabilityRooms.find((r) => r.id === room.id) ||
            rooms.find((r) => r.id === room.id) ||
            room
        );
    }, [room, availabilityRooms, rooms]);

    const todayIso = getLocalTodayIso();
    const defaultCheckIn = parseIsoYmd(searchParams?.checkIn) ? searchParams.checkIn : todayIso;
    const defaultCheckOut =
        parseIsoYmd(searchParams?.checkOut) && searchParams.checkOut > defaultCheckIn
            ? searchParams.checkOut
            : addDaysIso(defaultCheckIn, 1);

    const [selectedRange, setSelectedRange] = useState({
        checkIn: defaultCheckIn,
        checkOut: defaultCheckOut,
    });
    const [hasCustomRange, setHasCustomRange] = useState(false);
    const [imgError, setImgError] = useState(false);
    const enterTriggeredBtnRef = useRef(null);

    useEffect(() => {
        setSelectedRange({
            checkIn: defaultCheckIn,
            checkOut: defaultCheckOut,
        });
        setHasCustomRange(false);
    }, [liveRoom?.id, defaultCheckIn, defaultCheckOut]);

    useEffect(() => {
        setImgError(false);
    }, [liveRoom?.id, liveRoom?.image]);

    if (!liveRoom) return null;

    const state = resolveAvailabilityState(liveRoom);
    const nights = daysBetweenIso(selectedRange.checkIn, selectedRange.checkOut);
    const estimatedTotal =
        !hasCustomRange &&
        Number(liveRoom.estimatedTotal) > 0 &&
        Number(liveRoom.nights) === nights
            ? Number(liveRoom.estimatedTotal)
            : (Number(liveRoom.price) || 0) * nights;

    const searchIncludesToday = Boolean(
        selectedRange.checkIn &&
            selectedRange.checkOut &&
            selectedRange.checkIn <= todayIso &&
            selectedRange.checkOut > todayIso
    );

    const specs = [
        { Icon: Bed, label: 'Loại giường', value: liveRoom.beds || '1 Giường King' },
        { Icon: Ruler, label: 'Diện tích', value: liveRoom.size || '42 m²' },
        { Icon: Compass, label: 'Tầm nhìn', value: liveRoom.view || 'Hướng biển' },
        { Icon: Users, label: 'Sức chứa', value: `Tối đa ${liveRoom.maxGuests || 2} khách` },
    ];

    const handleTriggerBooking = () => {
        onBookRoom?.(liveRoom, {
            checkIn: selectedRange.checkIn,
            checkOut: selectedRange.checkOut,
            guests: searchParams?.guests,
        });
    };

    const makeBookingEnterHandlers = () => ({
        onKeyDown: (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                if (!e.repeat) {
                    enterTriggeredBtnRef.current = e.currentTarget;
                }
            }
        },
        onKeyUp: (e) => {
            if (e.key === 'Enter' && enterTriggeredBtnRef.current === e.currentTarget) {
                enterTriggeredBtnRef.current = null;
                e.preventDefault();
                e.stopPropagation();
                handleTriggerBooking();
            }
        },
        onBlur: (e) => {
            if (enterTriggeredBtnRef.current === e.currentTarget) {
                enterTriggeredBtnRef.current = null;
            }
        },
    });

    const handlePickSuggestedDate = () => {
        if (!liveRoom.nextAvailableDate) return;
        const nextCheckOut = addDaysIso(liveRoom.nextAvailableDate, nights);
        setSelectedRange({
            checkIn: liveRoom.nextAvailableDate,
            checkOut: nextCheckOut,
        });
        setHasCustomRange(true);
        onApplySuggestedDates?.(liveRoom.nextAvailableDate, nights);
    };

    const renderFooter = () => (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="font-mono text-title-md font-semibold text-on-surface tabular-nums">
                        {formatVND(liveRoom.price)}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-subtle">/ đêm</span>
                </div>
                <p className="font-mono text-mono-xs text-primary tabular-nums mt-0.5">
                    {`Tổng dự kiến (${nights} đêm): ${formatVND(estimatedTotal)} · Hỗ trợ không cọc hoặc cọc 50%`}
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                <Button variant="secondary" size="md" onClick={onClose}>
                    Đóng
                </Button>

                {state === 'MAINTENANCE' ? (
                    <Button
                        variant="secondary"
                        size="md"
                        disabled
                        leftIcon={<LockSimple size={16} weight="regular" aria-hidden="true" />}
                    >
                        Đang bảo trì
                    </Button>
                ) : state === 'AVAILABLE' || hasCustomRange ? (
                    <Button
                        variant="primary"
                        size="md"
                        {...makeBookingEnterHandlers()}
                        onClick={handleTriggerBooking}
                        rightIcon={<ArrowRight size={16} weight="bold" aria-hidden="true" />}
                    >
                        Đặt phòng ngay
                    </Button>
                ) : liveRoom.nextAvailableDate ? (
                    <>
                        <Button variant="primary" size="md" onClick={handlePickSuggestedDate}>
                            {`Đổi sang ${liveRoom.nextAvailableDate}`}
                        </Button>
                        <Button
                            variant="secondary"
                            size="md"
                            {...makeBookingEnterHandlers()}
                            onClick={handleTriggerBooking}
                        >
                            Đặt ngày khác
                        </Button>
                    </>
                ) : (
                    <Button
                        variant="primary"
                        size="md"
                        {...makeBookingEnterHandlers()}
                        onClick={handleTriggerBooking}
                        leftIcon={<CalendarBlank size={16} weight="regular" aria-hidden="true" />}
                    >
                        Chọn ngày khác & Đặt phòng
                    </Button>
                )}
            </div>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="xl"
            title={liveRoom.name}
            subtitle={`PHÒNG ${liveRoom.id} · HẠNG ${liveRoom.type}`}
            headerBadge={renderAvailabilityBadge(state, liveRoom, searchIncludesToday)}
            footer={renderFooter()}
        >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Photo, Notices, Specs, Description, Amenities */}
                <div className="lg:col-span-6 flex flex-col gap-5">
                    <div className="relative rounded-card overflow-hidden bg-surface-recessed border border-hairline aspect-[16/10]">
                        {liveRoom.image && !imgError ? (
                            <img
                                src={liveRoom.image}
                                alt={`${liveRoom.name} - Phòng ${liveRoom.id}`}
                                onError={() => setImgError(true)}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-on-surface-subtle p-6">
                                <Buildings size={36} weight="regular" aria-hidden="true" />
                                <span className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                                    Ảnh kiến trúc phòng {liveRoom.id}
                                </span>
                            </div>
                        )}

                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-control bg-surface/92 backdrop-blur-sm border border-hairline font-mono text-mono-xs font-medium text-on-surface shadow-xs">
                            Hạng {liveRoom.type}
                        </span>

                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-control bg-surface/92 backdrop-blur-sm border border-hairline font-mono text-mono-xs font-semibold text-on-surface inline-flex items-center gap-1 shadow-xs tabular-nums">
                            <Star size={13} weight="fill" className="text-amber-500" aria-hidden="true" />
                            <span>5.0</span>
                        </span>
                    </div>

                    {renderAvailabilityBanner(state, liveRoom)}

                    <section aria-label="Thông số phòng" className="flex flex-col gap-2.5">
                        <h3 className="font-label text-label-md uppercase tracking-[0.06em] text-on-surface-subtle">
                            Thông số kiến trúc
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {specs.map(({ Icon, label, value }) => (
                                <div
                                    key={label}
                                    className="bg-canvas border border-hairline rounded-control p-3 flex flex-col gap-1"
                                >
                                    <div className="flex items-center gap-1.5 text-on-surface-subtle">
                                        <Icon size={15} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                        <span className="font-mono text-[11px] leading-[14px] uppercase tracking-[0.04em]">
                                            {label}
                                        </span>
                                    </div>
                                    <span className="font-body text-body-sm font-medium text-on-surface break-words">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section aria-label="Không gian và trải nghiệm" className="flex flex-col gap-2">
                        <h3 className="font-label text-label-md uppercase tracking-[0.06em] text-on-surface-subtle">
                            Không gian & trải nghiệm
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted leading-relaxed text-pretty">
                            {getRoomDescription(liveRoom)}
                        </p>
                    </section>

                    <section aria-label="Tiện nghi tiêu chuẩn 5 sao" className="flex flex-col gap-2.5">
                        <h3 className="font-label text-label-md uppercase tracking-[0.06em] text-on-surface-subtle">
                            Tiện nghi tiêu chuẩn 5 sao
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {STANDARD_AMENITIES.map(({ Icon, label }) => (
                                <div
                                    key={label}
                                    className="px-3 py-2 rounded-control bg-canvas border border-hairline flex items-center gap-2.5 text-body-sm text-on-surface"
                                >
                                    <Icon size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                    <span className="truncate">{label}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                {/* Right Column: Live Room Calendar & 5-Star Deposit Policy */}
                <div className="lg:col-span-6 flex flex-col gap-4">
                    <section aria-label="Lịch trống trực tiếp" className="flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-label text-label-md uppercase tracking-[0.06em] text-on-surface-subtle inline-flex items-center gap-1.5">
                                <CalendarBlank size={15} weight="regular" className="text-primary" aria-hidden="true" />
                                <span>Lịch trống trực tiếp</span>
                            </h3>
                            {hasCustomRange && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedRange({ checkIn: defaultCheckIn, checkOut: defaultCheckOut });
                                        setHasCustomRange(false);
                                    }}
                                    className="font-label text-[12px] leading-[16px] text-primary hover:underline cursor-pointer"
                                >
                                    Khôi phục ngày tìm kiếm
                                </button>
                            )}
                        </div>

                        <div className="px-3 py-2 rounded-control bg-canvas border border-hairline flex flex-wrap items-center justify-between gap-2">
                            <span className="font-label text-[12px] text-on-surface-muted whitespace-nowrap">
                                Khoảng lưu trú
                            </span>
                            <span className="font-mono text-mono-xs font-semibold text-on-surface tabular-nums whitespace-nowrap">
                                {`${selectedRange.checkIn} → ${selectedRange.checkOut} · ${nights} đêm`}
                            </span>
                        </div>

                        <RoomAvailabilityCalendar
                            roomId={liveRoom.id}
                            checkIn={selectedRange.checkIn}
                            checkOut={selectedRange.checkOut}
                            onSelectRange={(range) => {
                                setSelectedRange(range);
                                setHasCustomRange(true);
                            }}
                        />
                    </section>

                    <section
                        aria-label="Chính sách lưu trú và cọc 5 sao"
                        className="bg-primary-soft/60 border border-primary-border rounded-card p-4 flex flex-col gap-3"
                    >
                        <div className="flex items-center gap-2">
                            <ShieldCheck size={18} weight="fill" className="text-primary shrink-0" aria-hidden="true" />
                            <h3 className="font-label text-label-md font-semibold text-on-surface">
                                Chính sách lưu trú & cọc 5 sao
                            </h3>
                        </div>
                        <ul className="flex flex-col gap-2">
                            {POLICY_ITEMS.map((item) => (
                                <li
                                    key={item}
                                    className="flex items-start gap-2 font-body text-[13px] leading-[19px] text-on-surface-muted"
                                >
                                    <CheckCircle
                                        size={15}
                                        weight="fill"
                                        className="text-primary shrink-0 mt-0.5"
                                        aria-hidden="true"
                                    />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </ModalShell>
    );
}
