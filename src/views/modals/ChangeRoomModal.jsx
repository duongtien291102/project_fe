import React, { useEffect, useMemo, useState } from 'react';
import { ArrowsLeftRight, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { formatDateVi } from '../../utils/dateUtils.js';
import {
    Button,
    FormField,
    FormSelect,
    ModalShell,
    StatusPill,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { translateStatus } from '../../i18n/domainTranslations.js';

const BLOCKING_BOOKING_STATUSES = new Set([
    'Đang giữ chỗ',
    'Chờ xác nhận thanh toán',
    'Chờ check-in',
    'Đã check-in',
]);

const ROOM_STATUS_PRIORITY = {
    'Trống': 0,
    'Đang dọn': 1,
    'Đã đặt': 2,
};

function normalizeYmd(value) {
    if (!value || typeof value !== 'string') return '';
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
    return match ? match[1] : '';
}

function hasScheduleOverlap(targetBooking, otherBooking) {
    const targetStart = normalizeYmd(targetBooking?.checkIn);
    const targetEnd = normalizeYmd(targetBooking?.checkOut);
    const otherStart = normalizeYmd(otherBooking?.checkIn);
    const otherEnd = normalizeYmd(otherBooking?.checkOut);
    if (!targetStart || !targetEnd || !otherStart || !otherEnd) return false;
    return otherStart < targetEnd && otherEnd > targetStart;
}

export default function ChangeRoomModal({
    isOpen = true,
    booking,
    rooms = [],
    bookings = [],
    onClose,
    onConfirmChangeRoom,
}) {
    const { locale, tx } = useI18n();
    const candidateRooms = useMemo(() => {
        if (!booking) return [];
        const conflictingRoomIds = new Set();
        (Array.isArray(bookings) ? bookings : []).forEach((other) => {
            if (!other || !other.roomId) return;
            if (String(other.id) === String(booking.id)) return;
            if (!BLOCKING_BOOKING_STATUSES.has(other.status)) return;
            if (hasScheduleOverlap(booking, other)) {
                conflictingRoomIds.add(String(other.roomId));
            }
        });

        return rooms
            .filter((r) => {
                if (!r || String(r.id) === String(booking.roomId)) return false;
                if (r.status === 'Bảo trì' || r.status === 'Đang thuê') return false;
                if (conflictingRoomIds.has(String(r.id))) return false;
                if (
                    booking.guestCount &&
                    r.maxGuests &&
                    Number(r.maxGuests) < Number(booking.guestCount)
                ) {
                    return false;
                }
                return true;
            })
            .slice()
            .sort((a, b) => {
                const prioA = ROOM_STATUS_PRIORITY[a.status] ?? 3;
                const prioB = ROOM_STATUS_PRIORITY[b.status] ?? 3;
                if (prioA !== prioB) return prioA - prioB;
                return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
            });
    }, [rooms, bookings, booking]);

    const [targetRoomId, setTargetRoomId] = useState(() => candidateRooms[0]?.id || '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        const stillValid = candidateRooms.some((r) => String(r.id) === String(targetRoomId));
        if (!stillValid) {
            setTargetRoomId(candidateRooms[0]?.id || '');
        }
    }, [booking?.id, candidateRooms, targetRoomId]);

    useEffect(() => {
        setErrorMsg('');
        setTargetRoomId(candidateRooms[0]?.id || '');
    }, [booking?.id]);

    if (!booking) return null;

    const currentRoom = rooms.find(r => String(r.id) === String(booking.roomId));
    const selectedRoom =
        candidateRooms.find(r => String(r.id) === String(targetRoomId)) || candidateRooms[0] || null;
    const availableCount = candidateRooms.filter(r => r.status === 'Trống').length;
    const fieldHelperText =
        availableCount > 0
            ? tx(
                  `Có ${availableCount} phòng Trống khả dụng và không trùng lịch (${formatDateVi(booking.checkIn)} → ${formatDateVi(booking.checkOut)}).${
                      selectedRoom && selectedRoom.status !== 'Trống'
                          ? ` Lưu ý: Phòng ${selectedRoom.id} hiện ở trạng thái "${selectedRoom.status}".`
                          : ''
                  }`,
                  `${availableCount} available room(s) with no conflict (${formatDateVi(booking.checkIn)} → ${formatDateVi(booking.checkOut)}).${
                      selectedRoom && selectedRoom.status !== 'Trống'
                          ? ` Note: Room ${selectedRoom.id} is currently "${translateStatus(selectedRoom.status, locale)}".`
                          : ''
                  }`
              )
            : tx(
                  `Hiện không có phòng "Trống" sẵn sàng ngay. Đang hiển thị ${candidateRooms.length} phòng không trùng lịch và không có khách đang ở.`,
                  `No vacant room is immediately ready. Showing ${candidateRooms.length} conflict-free unoccupied room(s).`
              );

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
                setErrorMsg(res?.message || tx('Không thể đổi sang phòng này.', 'Unable to switch to this room.'));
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
            title={tx('Đổi phòng cho khách', 'Change guest room')}
            subtitle={`${tx('Đơn', 'Booking')} ${booking.id} · ${booking.customerName}`}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
                    <Button variant="secondary" onClick={onClose}>
                        {tx('Hủy bỏ', 'Cancel')}
                    </Button>
                    <Button
                        type="submit"
                        form="changeRoomForm"
                        variant="primary"
                        loading={isSubmitting}
                        disabled={!selectedRoom}
                        leftIcon={<ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />}
                    >
                        {tx('Xác nhận đổi phòng', 'Confirm room change')}
                    </Button>
                </div>
            }
        >
            <form id="changeRoomForm" onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="bg-canvas border border-hairline rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-xs text-on-surface-subtle uppercase">
                            {tx('Phòng hiện tại', 'Current room')}
                        </span>
                        <StatusPill tone="info" status={booking.status} />
                    </div>
                    <p className="font-headline text-[16px] font-semibold text-on-surface">
                        {tx('Phòng', 'Room')} {booking.roomId} — {booking.roomName || currentRoom?.name || ''}
                    </p>
                    <p className="font-mono text-mono-xs text-on-surface-muted tabular-nums">
                        {formatDateVi(booking.checkIn)} → {formatDateVi(booking.checkOut)} ({nights} {tx('đêm', nights === 1 ? 'night' : 'nights')})
                        {booking.guestCount ? ` · ${booking.guestCount} ${tx('khách', Number(booking.guestCount) === 1 ? 'guest' : 'guests')}` : ''}
                    </p>
                </div>

                {candidateRooms.length === 0 ? (
                    <div
                        role="alert"
                        className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-3 text-[13px] text-status-occupied-text"
                    >
                        {tx(
                            'Không còn phòng nào trống hoặc không trùng lịch phù hợp để chuyển sang.',
                            'No other available, conflict-free rooms are suitable for transfer.'
                        )}
                    </div>
                ) : (
                    <FormField
                        label={tx('Chọn phòng mới muốn chuyển sang', 'Select destination room')}
                        required
                        helperText={fieldHelperText}
                    >
                        <FormSelect
                            value={selectedRoom?.id || ''}
                            onChange={e => {
                                setTargetRoomId(e.target.value);
                                setErrorMsg('');
                            }}
                        >
                            {candidateRooms.map(r => (
                                <option key={r.id} value={r.id}>
                                    {tx('Phòng', 'Room')} {r.id} · {r.name} ({r.type}) [{translateStatus(r.status || 'Trống', locale)}] — {formatVND(r.price)}/{tx('đêm', 'night')}
                                </option>
                            ))}
                        </FormSelect>
                    </FormField>
                )}

                {selectedRoom && (
                    <div className="bg-primary-soft border border-primary-border rounded-card p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">{tx('Tổng đơn hiện tại', 'Current total')}</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {formatVND(currentTotal)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">{tx(`Chênh lệch giá phòng (${nights} đêm)`, `Rate difference (${nights} ${nights === 1 ? 'night' : 'nights'})`)}</span>
                            <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                {diffAmount >= 0 ? `+${formatVND(diffAmount)}` : formatVND(diffAmount)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-body-sm">
                            <span className="text-on-surface-muted">{tx('Tiền cọc / đã thanh toán giữ nguyên', 'Existing deposit / paid amount')}</span>
                            <span className="font-mono text-mono-md text-primary tabular-nums">
                                {formatVND(paidAmount)}
                            </span>
                        </div>
                        <div className="border-t border-primary-border/60 pt-2 mt-1 flex items-center justify-between">
                            <span className="font-label text-label-md text-on-surface">
                                {tx('Tổng mới / Còn phải thu', 'New total / Balance due')}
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
                        className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2 text-[13px] text-status-occupied-text"
                    >
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
