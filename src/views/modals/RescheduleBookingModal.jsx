import React, { useMemo, useState } from 'react';
import { CalendarPlus, WarningCircle } from '@phosphor-icons/react';
import { formatVND } from '../../models/TransactionModel.js';
import { daysBetweenIso, formatDateVi, getLocalTodayIso } from '../../utils/dateUtils.js';
import {
    Button,
    FormField,
    FormInput,
    FormSelect,
    ModalShell,
} from '../../components/ui/index.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function RescheduleBookingModal({
    isOpen = true,
    booking,
    rooms = [],
    isStaff = false,
    returnTo = null,
    onClose,
    onConfirmReschedule,
}) {
    const { tx } = useI18n();
    const [newCheckIn, setNewCheckIn] = useState(booking?.checkIn || getLocalTodayIso());
    const [newCheckOut, setNewCheckOut] = useState(booking?.checkOut || getLocalTodayIso());
    const [targetRoomId, setTargetRoomId] = useState(booking?.roomId || '');
    const [overpaymentAction, setOverpaymentAction] = useState('KEEP_CREDIT');
    const [bankName, setBankName] = useState('');
    const [bankAccountNo, setBankAccountNo] = useState('');
    const [bankAccountName, setBankAccountName] = useState('');
    const [note, setNote] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const eligibleRooms = useMemo(
        () => rooms.filter((r) => r && r.status !== 'Bảo trì'),
        [rooms]
    );

    if (!booking) return null;

    const currentRoom = rooms.find((r) => String(r.id) === String(booking.roomId));
    const selectedRoom = rooms.find((r) => String(r.id) === String(targetRoomId)) || currentRoom;
    const newNights = Math.max(0, daysBetweenIso(newCheckIn, newCheckOut, { fallback: 0 }));
    const oldNights = Math.max(1, Number(booking.nights) || 1);
    const oldTotal = Number(booking.totalAmount) || 0;
    const paidAmount = Number(booking.paidAmount) || 0;
    const roomRate = Number(selectedRoom?.price) || 0;
    const discountPct = Number(booking.loyaltyDiscountPercent) || 0;
    const estimatedRoomNet = Math.max(0, Math.round(roomRate * newNights * (1 - discountPct / 100)));
    const estimatedTotal = newNights > 0 ? estimatedRoomNet : oldTotal;
    const overpaid = Math.max(0, paidAmount - estimatedTotal);
    const newRemaining = Math.max(0, estimatedTotal - paidAmount);
    const needsBank = overpaid > 0 && overpaymentAction === 'REFUND';

    const handleClose = () => {
        if (isSubmitting) return;
        onClose?.(returnTo);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        setErrorMsg('');

        if (!newCheckIn || !newCheckOut || newNights < 1) {
            setErrorMsg(tx('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.', 'Check-out must be at least 1 night after check-in.'));
            return;
        }
        if (needsBank && (!bankName.trim() || !bankAccountNo.trim() || !bankAccountName.trim())) {
            setErrorMsg(tx('Vui lòng nhập đầy đủ thông tin ngân hàng để hoàn phần chênh lệch.', 'Please provide bank details to refund the difference.'));
            return;
        }

        setIsSubmitting(true);
        try {
            const payload = {
                newCheckIn,
                newCheckOut,
                targetRoomId: targetRoomId && targetRoomId !== booking.roomId ? targetRoomId : undefined,
                overpaymentAction: overpaid > 0 ? overpaymentAction : 'KEEP_CREDIT',
                bankName: needsBank ? bankName.trim() : undefined,
                bankAccountNo: needsBank ? bankAccountNo.trim() : undefined,
                bankAccountName: needsBank ? bankAccountName.trim() : undefined,
                note: note.trim() || undefined,
            };
            const res = await onConfirmReschedule?.(booking.id, payload, returnTo);
            if (!res?.ok) {
                setErrorMsg(res?.message || tx('Không thể đổi lịch lưu trú.', 'Unable to reschedule booking.'));
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={handleClose}
            size="md"
            title={tx('Đổi lịch lưu trú', 'Reschedule Stay')}
            subtitle={`${tx('Đơn', 'Booking')} ${booking.id} · ${tx('Hiện tại:', 'Current:')} ${formatDateVi(booking.checkIn)} → ${formatDateVi(booking.checkOut)}`}
            className="bg-surface!"
            bodyClassName="bg-surface"
            footer={
                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5">
                    <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
                        {tx('Hủy bỏ', 'Cancel')}
                    </Button>
                    <Button
                        type="submit"
                        form="rescheduleBookingForm"
                        variant="primary"
                        loading={isSubmitting}
                        leftIcon={<CalendarPlus size={16} weight="bold" aria-hidden="true" />}
                    >
                        {tx('Xác nhận đổi lịch', 'Confirm new dates')}
                    </Button>
                </div>
            }
        >
            <form id="rescheduleBookingForm" onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label={tx('Ngày nhận phòng mới', 'New check-in')} required>
                        <FormInput
                            type="date"
                            value={newCheckIn}
                            min={isStaff ? undefined : getLocalTodayIso()}
                            onChange={(e) => { setNewCheckIn(e.target.value); setErrorMsg(''); }}
                        />
                    </FormField>
                    <FormField label={tx('Ngày trả phòng mới', 'New check-out')} required>
                        <FormInput
                            type="date"
                            value={newCheckOut}
                            min={newCheckIn || getLocalTodayIso()}
                            onChange={(e) => { setNewCheckOut(e.target.value); setErrorMsg(''); }}
                        />
                    </FormField>
                </div>

                <FormField label={tx('Phòng lưu trú (tùy chọn đổi kết hợp)', 'Room (optional combined change)')}>
                    <FormSelect value={targetRoomId} onChange={(e) => setTargetRoomId(e.target.value)}>
                        {eligibleRooms.map((r) => (
                            <option key={r.id} value={r.id}>
                                {tx('Phòng', 'Room')} {r.id} · {r.name} — {formatVND(r.price)}/{tx('đêm', 'night')}
                            </option>
                        ))}
                    </FormSelect>
                </FormField>

                <div className="bg-primary-soft/60 border border-primary-border rounded-card p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Số đêm cũ / mới', 'Nights (old → new)')}</span>
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                            {oldNights} → {newNights || '—'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Ước tính tiền phòng mới', 'Est. new room total')}</span>
                        <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                            {formatVND(estimatedTotal)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm">
                        <span className="text-on-surface-muted">{tx('Đã thanh toán / cọc', 'Already paid')}</span>
                        <span className="font-mono text-mono-md text-primary tabular-nums">
                            {formatVND(paidAmount)}
                        </span>
                    </div>
                    <div className="border-t border-primary-border pt-2 flex items-center justify-between">
                        <span className="font-label text-label-md text-on-surface">
                            {overpaid > 0 ? tx('Chênh lệch trả thừa', 'Overpayment') : tx('Còn lại cần thu', 'Remaining balance')}
                        </span>
                        <span className={`font-mono text-[15px] font-semibold tabular-nums ${overpaid > 0 ? 'text-primary' : 'text-status-occupied-text'}`}>
                            {formatVND(overpaid > 0 ? overpaid : newRemaining)}
                        </span>
                    </div>
                    <p className="text-[11px] text-on-surface-subtle">
                        {tx('Lưu ý: Tổng tiền chính thức (bao gồm dịch vụ cộng thêm) sẽ được hệ thống tính lại khi lưu.', 'Note: Final total (including add-ons) is recalculated server-side.')}
                    </p>
                </div>

                {overpaid > 0 && (
                    <div className="flex flex-col gap-2">
                        <span className="font-label text-label-md text-on-surface">
                            {tx('Xử lý khoản chênh lệch trả thừa', 'How to handle overpayment')}
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setOverpaymentAction('KEEP_CREDIT')}
                                className={`p-3 rounded-control border text-left cursor-pointer ${
                                    overpaymentAction === 'KEEP_CREDIT'
                                        ? 'border-primary bg-primary-soft text-primary'
                                        : 'border-hairline bg-surface text-on-surface-muted'
                                }`}
                            >
                                <div className="font-label text-label-md">{tx('Bảo lưu Credit', 'Keep as Credit')}</div>
                                <div className="text-[12px] opacity-85">{tx('Trừ vào Minibar / Spa', 'Offset minibar / spa')}</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setOverpaymentAction('REFUND')}
                                className={`p-3 rounded-control border text-left cursor-pointer ${
                                    overpaymentAction === 'REFUND'
                                        ? 'border-primary bg-primary-soft text-primary'
                                        : 'border-hairline bg-surface text-on-surface-muted'
                                }`}
                            >
                                <div className="font-label text-label-md">{tx('Hoàn tiền ngân hàng', 'Bank refund')}</div>
                                <div className="text-[12px] opacity-85">{tx('Gửi yêu cầu chờ duyệt', 'Queue refund request')}</div>
                            </button>
                        </div>
                        {needsBank && (
                            <div className="bg-canvas border border-hairline rounded-card p-3 flex flex-col gap-2.5 mt-1">
                                <FormField label={tx('Ngân hàng', 'Bank')} required>
                                    <FormInput value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="MB Bank, Vietcombank..." />
                                </FormField>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <FormField label={tx('Số tài khoản', 'Account no.')} required>
                                        <FormInput value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} />
                                    </FormField>
                                    <FormField label={tx('Chủ tài khoản', 'Account holder')} required>
                                        <FormInput value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} />
                                    </FormField>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <FormField label={tx('Ghi chú đổi lịch', 'Reschedule note')}>
                    <FormInput
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={tx('VD: Khách lùi lịch bay 2 ngày...', 'e.g. Flight shifted by 2 days...')}
                    />
                </FormField>

                {errorMsg && (
                    <div role="alert" className="bg-status-occupied-bg border border-status-occupied-dot/35 rounded-control p-3 flex items-start gap-2 text-[13px] text-status-occupied-text">
                        <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5 text-status-occupied-dot" aria-hidden="true" />
                        <span>{errorMsg}</span>
                    </div>
                )}
            </form>
        </ModalShell>
    );
}
