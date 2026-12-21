import React from 'react';
import { ArrowRight, CalendarBlank, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../../models/TransactionModel.js';
import { formatDateVi } from '../../../utils/dateUtils.js';
import { Button } from '../../../components/ui/index.js';

export function BookingConflictBanner({
    conflictRef,
    conflictInfo,
    isWalkIn,
    onRegisterWaitlist,
    waitlistRegistered,
    waitlistSubmitting,
    onJoinWaitlist,
    onApplyNextAvailableDate,
    onPickAlternativeRoom,
}) {
    if (!conflictInfo) return null;

    return (
        <div
            ref={conflictRef}
            role="alert"
            className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-card p-4 flex flex-col gap-3"
        >
            <div className="flex items-start gap-2.5">
                <WarningCircle
                    size={18}
                    weight="fill"
                    className="text-status-occupied-text shrink-0 mt-0.5"
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                    <h4 className="font-headline text-[15px] leading-[20px] font-semibold text-status-occupied-text">
                        Trùng lịch đặt phòng
                    </h4>
                    <p className="font-body text-body-sm text-on-surface mt-0.5">
                        {conflictInfo.message}
                    </p>
                </div>
            </div>

            {Array.isArray(conflictInfo.conflictingDates) &&
                conflictInfo.conflictingDates.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-label text-[12px] leading-[16px] text-on-surface-muted mr-1">
                            Các đêm bị trùng:
                        </span>
                        {conflictInfo.conflictingDates.map((dt) => (
                            <span
                                key={dt}
                                className="px-2 py-0.5 rounded-[6px] bg-surface border border-status-occupied-dot/30 font-mono text-mono-xs text-status-occupied-text tabular-nums"
                            >
                                {formatDateVi(dt)}
                            </span>
                        ))}
                    </div>
                )}

            <div className="flex flex-wrap items-center gap-2">
                {conflictInfo.nextAvailableDate && (
                    <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<CalendarBlank size={15} weight="regular" aria-hidden="true" />}
                        onClick={onApplyNextAvailableDate}
                    >
                        {`Đổi sang ngày trống gần nhất (${formatDateVi(conflictInfo.nextAvailableDate)})`}
                    </Button>
                )}
                {!isWalkIn && onRegisterWaitlist && conflictInfo.waitlistEligible !== false && (
                    <Button
                        variant={waitlistRegistered ? 'secondary' : 'outline'}
                        size="sm"
                        disabled={waitlistSubmitting || waitlistRegistered}
                        onClick={onJoinWaitlist}
                    >
                        {waitlistRegistered
                            ? 'Đã đăng ký danh sách chờ (Ưu tiên 10 phút)'
                            : waitlistSubmitting
                                ? 'Đang đăng ký...'
                                : 'Thông báo khi có phòng (Waitlist)'}
                    </Button>
                )}
            </div>

            {Array.isArray(conflictInfo.alternativeRooms) &&
                conflictInfo.alternativeRooms.length > 0 && (
                    <div className="flex flex-col gap-2 pt-2 border-t border-status-occupied-dot/20">
                        <span className="font-label text-[12px] leading-[16px] text-on-surface-muted">
                            Hoặc chọn phòng còn trống cùng khoảng ngày:
                        </span>
                        <div className="flex flex-col gap-2">
                            {conflictInfo.alternativeRooms.slice(0, 3).map((alt) => (
                                <div
                                    key={alt.id}
                                    className="bg-surface border border-hairline rounded-control p-3 flex flex-wrap items-center justify-between gap-3"
                                >
                                    <div className="min-w-0 flex-1">
                                        <span className="font-mono text-mono-xs uppercase text-on-surface-subtle block">
                                            {`PHÒNG ${alt.id}${alt.type ? ` · ${alt.type}` : ''}`}
                                        </span>
                                        <div className="font-body text-body-sm font-medium text-on-surface truncate">
                                            {alt.name}
                                        </div>
                                        <span className="font-mono text-mono-xs text-primary font-semibold tabular-nums">
                                            {`${formatVND(alt.price)} / đêm`}
                                        </span>
                                    </div>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        rightIcon={<ArrowRight size={14} weight="bold" aria-hidden="true" />}
                                        onClick={() => onPickAlternativeRoom(alt)}
                                    >
                                        Chọn phòng này
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
        </div>
    );
}
