import React, { useMemo } from 'react';
import {
    Check,
    IdentificationCard,
    Info,
    QrCode,
    ShieldCheck,
    WarningCircle,
} from '@phosphor-icons/react';
import { Button, ModalShell, StatusPill } from '../../components/ui/index.js';
import { formatDateVi } from '../../utils/dateUtils.js';

export default function AdminCccdViewModal({
    isOpen = true,
    booking,
    customerProfile = null,
    user = null,
    bookings = [],
    currentUser = null,
    onClose,
}) {
    const resolvedProfile = useMemo(() => {
        if (!booking) return null;
        const explicitProfile =
            customerProfile || user || booking.user || booking.customerProfile || null;
        if (explicitProfile) return explicitProfile;
        if (currentUser) {
            const matchById =
                booking.userId && currentUser.id && String(currentUser.id) === String(booking.userId);
            const matchByUsername =
                booking.username &&
                currentUser.username &&
                String(currentUser.username).toLowerCase() === String(booking.username).toLowerCase();
            const matchByCccd =
                booking.cccd && currentUser.cccd && String(currentUser.cccd) === String(booking.cccd);
            if (matchById || matchByUsername || matchByCccd) return currentUser;
        }
        return null;
    }, [booking, customerProfile, user, currentUser]);

    const fallbackBooking = useMemo(() => {
        if (!booking || !Array.isArray(bookings) || bookings.length === 0) return null;
        return (
            bookings.find((other) => {
                if (!other || String(other.id) === String(booking.id)) return false;
                if (!other.cccdFront && !other.cccdBack) return false;
                const sameUserId =
                    booking.userId && other.userId && String(other.userId) === String(booking.userId);
                const sameCccd =
                    booking.cccd && other.cccd && String(other.cccd) === String(booking.cccd);
                return Boolean(sameUserId || sameCccd);
            }) || null
        );
    }, [booking, bookings]);

    if (!booking) return null;

    const resolvedFront =
        booking.cccdFront ||
        booking.profileCccdFront ||
        resolvedProfile?.cccdFront ||
        fallbackBooking?.cccdFront ||
        '';
    const resolvedBack =
        booking.cccdBack ||
        booking.profileCccdBack ||
        resolvedProfile?.cccdBack ||
        fallbackBooking?.cccdBack ||
        '';
    const isFrontFallback = !booking.cccdFront && Boolean(resolvedFront);
    const isBackFallback = !booking.cccdBack && Boolean(resolvedBack);
    const usedAnyFallback = isFrontFallback || isBackFallback;
    const isMissingAnyImage = !resolvedFront || !resolvedBack;

    const resolvedCccd = booking.cccd || resolvedProfile?.cccd || '';
    const resolvedDob = booking.dob || resolvedProfile?.dob || '';
    const resolvedCccdDate = booking.cccdDate || resolvedProfile?.cccdDate || '';
    const resolvedCccdPlace = booking.cccdPlace || resolvedProfile?.cccdPlace || '';

    const hasBothImages = Boolean(resolvedFront && resolvedBack);
    const hasCccdNumber = Boolean(resolvedCccd);

    const subtitle = `${booking.id ? `${booking.id} · ` : ''}${
        booking.roomId ? `PHÒNG ${booking.roomId}` : 'ĐỐI CHIẾU LƯU TRÚ'
    }`;

    const headerBadge = (
        <StatusPill
            size="sm"
            tone={hasBothImages ? (usedAnyFallback ? 'info' : 'available') : hasCccdNumber ? 'pending' : 'occupied'}
            label={
                hasBothImages
                    ? usedAnyFallback
                        ? 'Đối chiếu từ hồ sơ khách'
                        : 'Đã đủ ảnh CCCD'
                    : hasCccdNumber
                      ? 'Thiếu ảnh CCCD'
                      : 'Chưa cập nhật CCCD'
            }
        />
    );

    const footer = (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 font-body text-[13px] leading-[18px] text-on-surface-muted">
                <ShieldCheck
                    size={16}
                    weight="regular"
                    className="text-primary shrink-0"
                    aria-hidden="true"
                />
                <span>Kiểm tra thông tin lưu trú theo quy định khai báo tạm trú.</span>
            </div>
            <Button
                variant="primary"
                size="md"
                leftIcon={<Check size={16} weight="bold" aria-hidden="true" />}
                onClick={onClose}
                className="w-full sm:w-auto"
            >
                Đã kiểm tra &amp; khớp thông tin
            </Button>
        </div>
    );

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            title="Chi tiết định danh CCCD khách lưu trú"
            subtitle={subtitle}
            headerBadge={headerBadge}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={footer}
        >
            {/* Bảng tóm tắt định danh */}
            <div className="bg-canvas border border-hairline rounded-card p-4 sm:p-5 flex flex-col gap-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-hairline">
                    <div className="min-w-0">
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Họ tên khách
                        </span>
                        <strong className="font-headline text-[17px] leading-[24px] font-semibold text-on-surface block mt-1">
                            {booking.customerName || resolvedProfile?.name || '---'}
                        </strong>
                        {(booking.phone || resolvedProfile?.phone) && (
                            <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums block mt-0.5">
                                SĐT: {booking.phone || resolvedProfile?.phone}
                            </span>
                        )}
                    </div>

                    <div className="min-w-0">
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Số CCCD / Passport
                        </span>
                        <strong className="font-mono text-[20px] leading-[26px] font-semibold text-primary tabular-nums tracking-wide block mt-1 break-all">
                            {resolvedCccd || 'CHƯA CẬP NHẬT'}
                        </strong>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Ngày sinh
                        </span>
                        <div className="font-mono text-mono-md font-medium text-on-surface tabular-nums mt-0.5">
                            {resolvedDob ? formatDateVi(resolvedDob) : '---'}
                        </div>
                    </div>
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Ngày cấp
                        </span>
                        <div className="font-mono text-mono-md font-medium text-on-surface tabular-nums mt-0.5">
                            {resolvedCccdDate ? formatDateVi(resolvedCccdDate) : '---'}
                        </div>
                    </div>
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Nơi cấp
                        </span>
                        <div className="font-body text-body-sm font-medium text-on-surface mt-0.5">
                            {resolvedCccdPlace || '---'}
                        </div>
                    </div>
                </div>
            </div>

            {/* 2 khung ảnh CCCD Mặt Trước / Mặt Sau */}
            <div className="flex flex-col gap-3">
                <h3 className="flex items-center gap-2 font-headline text-[15px] leading-[22px] font-semibold text-on-surface">
                    <IdentificationCard
                        size={18}
                        weight="regular"
                        className="text-primary shrink-0"
                        aria-hidden="true"
                    />
                    <span>Ảnh chụp Căn cước công dân đối chiếu</span>
                </h3>

                {usedAnyFallback && (
                    <div
                        role="note"
                        className="rounded-control bg-status-info-bg border border-status-info-dot/30 px-3.5 py-2.5 flex items-start gap-2.5 text-status-info-text font-body text-[13px] leading-[18px]"
                    >
                        <Info
                            size={17}
                            weight="fill"
                            className="shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <span>
                            Đơn đặt phòng cũ này chưa lưu trực tiếp ảnh CCCD tại thời điểm đặt. Hệ thống đang hiển thị ảnh mới nhất lấy từ{' '}
                            {resolvedProfile ? 'hồ sơ khách hàng' : 'đơn đặt phòng gần hơn của cùng khách hàng'} để lễ tân tham khảo đối chiếu.
                        </span>
                    </div>
                )}

                {isMissingAnyImage && (
                    <div
                        role="note"
                        className="rounded-control bg-status-pending-bg border border-status-pending-dot/35 px-3.5 py-2.5 flex items-start gap-2.5 text-status-pending-text font-body text-[13px] leading-[18px]"
                    >
                        <WarningCircle
                            size={17}
                            weight="fill"
                            className="shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <span>
                            Đơn đặt phòng cũ chưa có đủ ảnh chụp CCCD mặt trước/mặt sau trong dữ liệu lưu trữ và hồ sơ khách hiện chưa có ảnh bổ sung. Vui lòng kiểm tra bản gốc tại quầy lễ tân khi check-in.
                        </span>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-hairline rounded-control p-3 bg-canvas flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                Mặt trước
                            </span>
                            {resolvedFront && (
                                <span
                                    className={`font-mono text-[11px] font-medium ${
                                        isFrontFallback
                                            ? 'text-status-info-text'
                                            : 'text-status-available-text'
                                    }`}
                                >
                                    {isFrontFallback ? 'Từ hồ sơ khách' : 'Đã tải lên'}
                                </span>
                            )}
                        </div>
                        {resolvedFront ? (
                            <div className="aspect-[16/10] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                                <img
                                    src={resolvedFront}
                                    alt="CCCD Mặt Trước"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="aspect-[16/10] w-full rounded-control border border-dashed border-hairline bg-surface flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                                <IdentificationCard
                                    size={32}
                                    weight="regular"
                                    className="text-primary/60"
                                    aria-hidden="true"
                                />
                                <span className="font-body text-body-sm font-medium text-on-surface-muted">
                                    Chưa có ảnh mặt trước
                                </span>
                                <span className="font-mono text-mono-xs text-on-surface-subtle">
                                    Đối chiếu bản cứng tại quầy lễ tân
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="border border-hairline rounded-control p-3 bg-canvas flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                Mặt sau
                            </span>
                            {resolvedBack && (
                                <span
                                    className={`font-mono text-[11px] font-medium ${
                                        isBackFallback
                                            ? 'text-status-info-text'
                                            : 'text-status-available-text'
                                    }`}
                                >
                                    {isBackFallback ? 'Từ hồ sơ khách' : 'Đã tải lên'}
                                </span>
                            )}
                        </div>
                        {resolvedBack ? (
                            <div className="aspect-[16/10] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                                <img
                                    src={resolvedBack}
                                    alt="CCCD Mặt Sau"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="aspect-[16/10] w-full rounded-control border border-dashed border-hairline bg-surface flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                                <QrCode
                                    size={32}
                                    weight="regular"
                                    className="text-on-surface-muted/70"
                                    aria-hidden="true"
                                />
                                <span className="font-body text-body-sm font-medium text-on-surface-muted">
                                    Chưa có ảnh mặt sau
                                </span>
                                <span className="font-mono text-mono-xs text-on-surface-subtle">
                                    Cục CS QLHC về TTXH
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ModalShell>
    );
}
