import React from 'react';
import {
    Check,
    IdentificationCard,
    QrCode,
    ShieldCheck,
} from '@phosphor-icons/react';
import { Button, ModalShell, StatusPill } from '../../components/ui/index.js';

export default function AdminCccdViewModal({ isOpen = true, booking, onClose }) {
    if (!booking) return null;

    const hasBothImages = Boolean(booking.cccdFront && booking.cccdBack);
    const hasCccdNumber = Boolean(booking.cccd);

    const subtitle = `${booking.id ? `${booking.id} · ` : ''}${
        booking.roomId ? `PHÒNG ${booking.roomId}` : 'ĐỐI CHIẾU LƯU TRÚ'
    }`;

    const headerBadge = (
        <StatusPill
            size="sm"
            tone={hasBothImages ? 'available' : hasCccdNumber ? 'info' : 'pending'}
            label={
                hasBothImages
                    ? 'Đã đủ ảnh CCCD'
                    : hasCccdNumber
                      ? 'Đã khai báo số'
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
                            {booking.customerName || '---'}
                        </strong>
                        {booking.phone && (
                            <span className="font-mono text-mono-xs text-on-surface-muted tabular-nums block mt-0.5">
                                SĐT: {booking.phone}
                            </span>
                        )}
                    </div>

                    <div className="min-w-0">
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Số CCCD / Passport
                        </span>
                        <strong className="font-mono text-[20px] leading-[26px] font-semibold text-primary tabular-nums tracking-wide block mt-1 break-all">
                            {booking.cccd || 'CHƯA CẬP NHẬT'}
                        </strong>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Ngày sinh
                        </span>
                        <div className="font-mono text-mono-md font-medium text-on-surface tabular-nums mt-0.5">
                            {booking.dob || '---'}
                        </div>
                    </div>
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Ngày cấp
                        </span>
                        <div className="font-mono text-mono-md font-medium text-on-surface tabular-nums mt-0.5">
                            {booking.cccdDate || '---'}
                        </div>
                    </div>
                    <div>
                        <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle block">
                            Nơi cấp
                        </span>
                        <div className="font-body text-body-sm font-medium text-on-surface mt-0.5">
                            {booking.cccdPlace || '---'}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-hairline rounded-control p-3 bg-canvas flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-mono-xs uppercase tracking-wider text-on-surface-subtle">
                                Mặt trước
                            </span>
                            {booking.cccdFront && (
                                <span className="font-mono text-[11px] text-status-available-text font-medium">
                                    Đã tải lên
                                </span>
                            )}
                        </div>
                        {booking.cccdFront ? (
                            <div className="aspect-[16/10] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                                <img
                                    src={booking.cccdFront}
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
                                    Chưa cập nhật ảnh mặt trước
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
                            {booking.cccdBack && (
                                <span className="font-mono text-[11px] text-status-available-text font-medium">
                                    Đã tải lên
                                </span>
                            )}
                        </div>
                        {booking.cccdBack ? (
                            <div className="aspect-[16/10] w-full rounded-control overflow-hidden border border-hairline bg-surface">
                                <img
                                    src={booking.cccdBack}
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
                                    Chưa cập nhật ảnh mặt sau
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
