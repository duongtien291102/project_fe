import React, { useMemo, useState } from 'react';
import { ArrowsLeftRight, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import {
    Button,
    FormField,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';

export default function ChangeRoomModal({
    isOpen = true,
    booking,
    rooms = [],
    onClose,
    onConfirmChangeRoom,
}) {
    const candidateRooms = useMemo(() => {
        if (!booking) return [];
        return rooms.filter(
            r =>
                r.id !== booking.roomId &&
                r.status !== 'Bảo trì' &&
                (!booking.guestCount || !r.maxGuests || Number(r.maxGuests) >= Number(booking.guestCount))
        );
    }, [rooms, booking]);

    const [targetRoomId, setTargetRoomId] = useState(() => candidateRooms[0]?.id || '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    if (!booking) return null;

    const currentRoom = rooms.find(r => r.id === booking.roomId);
    const selectedRoom = candidateRooms.find(r => r.id === targetRoomId) || candidateRooms[0] || null;

    const nights = Number(booking.nights) > 0 ? Number(booking.nights) : 1;
    const oldRoomPrice = Number(currentRoom?.price) || 0;
    const newRoomPrice = Number(selectedRoom?.price) || 0;
    const currentTotal = Number(booking.totalAmount) || 0;
    const paidAmount = Number(booking.paidAmount) || 0;

    const estimatedTotal = selectedRoom
        ? currentRoom
            ? Math.max(0, currentTotal + (newRoomPrice - oldRoomPrice) * nights)
            : Math.max(0, newRoomPrice * nights)
        : currentTotal;
    const estimatedRemaining = Math.max(0, estimatedTotal - paidAmount);
    const diffAmount = estimatedTotal - currentTotal;

    const handleSubmit = async e => {
        e.preventDefault();
        if (!selectedRoom || isSubmitting) return;
        setErrorMsg('');
        setIsSubmitting(true);
        try {
            const res = await onConfirmChangeRoom?.(booking.id, selectedRoom.id);
            if (!res?.ok) {
                setErrorMsg(res?.message || 'Không thể đổi sang phòng này.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            title="Đổi phòng cho khách"
            subtitle={`Đơn ${booking.id} · ${booking.customerName}`}
            footer={
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
                    <Button variant="secondary" onClick={onClose}>
                        Hủy bỏ
                    </Button>
                    <Button
                        type="submit"
                        form="changeRoomForm"
                        variant="primary"
                        loading={isSubmitting}
                        disabled={!selectedRoom}
                        leftIcon={<ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />}
                    >
                        Xác nhận đổi phòng
                    </Button>
                </div>
            }
        >
            <form id="changeRoomForm" onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs text-on-surface-subtle uppercase">
                            Phòng hiện tại
                        </span>
                        <StatusPill tone="info" label={booking.status} />
                    </div>
                    <p className="font-headline text-[16px] font-semibold text-on-surface">
                        Phòng {booking.roomId} — {booking.roomName || currentRoom?.name || ''}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                        {booking.checkIn} → {booking.checkOut} ({nights} đêm)
                        {booking.guestCount ? ` · ${booking.guestCount} khách` : ''}
                    </p>
                </div>

                {candidateRooms.length === 0 ? (
                    <div
                        role="alert"
                        className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-control p-3 text-[13px] text-status-occupied-text"
                    >
                        Không còn phòng nào khả dụng phù hợp để chuyển sang.
                    </div>
                ) : (
                    <FormField label="Chọn phòng mới muốn chuyển sang" required>
                        <FormSelect
                            value={selectedRoom?.id || ''}
                            onChange={e => {
                                setTargetRoomId(e.target.value);
                                setErrorMsg('');
                            }}
                        >
                            {candidateRooms.map(r => (
                                <option key={r.id} value={r.id}>
                                    Phòng {r.id} · {r.name} ({r.type}) — {formatVND(r.price)}/đêm
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>
                )}

                {selectedRoom && (
                    <div className="bg-primary-soft/60 border border-primary-border rounded-card p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Tổng đơn hiện tại</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {formatVND(currentTotal)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Chênh lệch giá phòng ({nights} đêm)</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {diffAmount >= 0 ? `+${formatVND(diffAmount)}` : formatVND(diffAmount)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">Tiền cọc / đã thanh toán giữ nguyên</span>
                            <span className="font-mono text-mono-md text-primary tabular-nums">
                                {formatVND(paidAmount)}
                            </span>
                        </div>
                        <div className="border-t border-primary-border/60 pt-2 mt-1 flex items-center justify-between">
                            <span className="font-label text-label-md text-on-surface">
                                Tổng mới / Còn phải thu
                            </span>
                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                                {formatVND(estimatedTotal)} / {formatVND(estimatedRemaining)}
                            </span>
                        </div>
                    </div>
                )}

                {errorMsg && (
                    <div
                        role="alert"
                        className="bg-status-occupied-bg/55 border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2 text-[13px] text-status-occupied-text"
                    >
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
