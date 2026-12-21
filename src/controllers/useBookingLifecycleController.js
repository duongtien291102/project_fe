/**
 * Quản lý nghiệp vụ vòng đời đặt phòng: hủy theo chính sách & hoàn tiền,
 * đổi lịch lưu trú, No-Show / khôi phục, và duyệt/chi hoàn tiền 2 lớp.
 */

import { useCallback, useState } from 'react';
import { ApiService } from '../models/ApiService.js';
import { formatVND } from '../models/TransactionModel.js';
import { tr } from '../i18n/localeStore.js';

export function useBookingLifecycleController({
    setBookings,
    openModal,
    closeModal,
    openConfirmDialog,
    addToast,
    syncLight,
    fetchAvailability,
    fetchFinancialSummary
}) {
    const [refundRequests, setRefundRequests] = useState([]);
    const [isLoadingRefunds, setIsLoadingRefunds] = useState(false);
    const [refundsError, setRefundsError] = useState(false);

    const refreshAfterMutation = useCallback(() => {
        syncLight?.();
        fetchAvailability?.();
        fetchFinancialSummary?.().catch(() => null);
    }, [syncLight, fetchAvailability, fetchFinancialSummary]);

    const fetchRefundRequests = useCallback(async (status = 'ALL') => {
        setIsLoadingRefunds(true);
        try {
            const res = await ApiService.getRefundRequests(status);
            if (res?.ok && Array.isArray(res.data)) {
                setRefundRequests(res.data);
                setRefundsError(false);
                return res.data;
            }
            setRefundsError(true);
            return null;
        } finally {
            setIsLoadingRefunds(false);
        }
    }, []);

    const resetRefundState = useCallback(() => {
        setRefundRequests([]);
        setRefundsError(false);
    }, []);

    const upsertBooking = useCallback((updated) => {
        if (updated && updated.id) {
            setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        }
    }, [setBookings]);

    const handleOpenCancelModal = (booking, options = {}) => {
        if (!booking?.id) return;
        openModal('cancelBooking', {
            booking,
            isStaff: Boolean(options.isStaff),
            returnTo: options.returnTo || null
        });
    };

    const handleOpenRescheduleModal = (booking, options = {}) => {
        if (!booking?.id) return;
        openModal('rescheduleBooking', {
            booking,
            isStaff: Boolean(options.isStaff),
            returnTo: options.returnTo || null
        });
    };

    const handleOpenNoShowModal = (booking) => {
        if (!booking?.id) return;
        openModal('noShow', { booking });
    };

    const closeOrReturn = (returnTo) => {
        if (returnTo === 'myBookings') {
            openModal('myBookings');
        } else {
            closeModal();
        }
    };

    const handleConfirmCancelWithPolicy = async (bookingId, payload, returnTo = null) => {
        const res = await ApiService.cancelBookingWithPolicy(bookingId, payload);
        if (!res.ok) {
            addToast(
                tr('Hủy đơn thất bại', 'Cancellation failed'),
                res.message || tr('Không thể hủy đơn đặt phòng.', 'Could not cancel booking.'),
                'danger'
            );
            return res;
        }
        upsertBooking(res.data);
        closeOrReturn(returnTo);
        const refundAmt = Number(res.data?.refundAmount) || 0;
        const refundStatus = res.data?.refundStatus;
        addToast(
            tr('Đã hủy đơn đặt phòng', 'Booking cancelled'),
            refundAmt > 0
                ? refundStatus === 'CREDIT_HELD'
                    ? tr(
                          `Đơn ${bookingId} đã hủy. Đã bảo lưu ${formatVND(refundAmt)} Credit trên đơn.`,
                          `Booking ${bookingId} cancelled. ${formatVND(refundAmt)} retained as Credit.`
                      )
                    : tr(
                          `Đơn ${bookingId} đã hủy và tạo yêu cầu hoàn ${formatVND(refundAmt)} chờ duyệt.`,
                          `Booking ${bookingId} cancelled. Refund request of ${formatVND(refundAmt)} queued for approval.`
                      )
                : tr(
                      `Đơn ${bookingId} đã hủy và giải phóng lịch phòng.`,
                      `Booking ${bookingId} cancelled and dates released.`
                  ),
            'info'
        );
        refreshAfterMutation();
        fetchRefundRequests().catch(() => null);
        return res;
    };

    const handleConfirmReschedule = async (bookingId, payload, returnTo = null) => {
        const res = await ApiService.rescheduleBooking(bookingId, payload);
        if (!res.ok) {
            addToast(
                tr('Đổi lịch thất bại', 'Reschedule failed'),
                res.message || tr('Không thể đổi lịch lưu trú.', 'Could not reschedule stay.'),
                'danger'
            );
            return res;
        }
        upsertBooking(res.data);
        closeOrReturn(returnTo);
        addToast(
            tr('Đổi lịch thành công', 'Stay rescheduled'),
            tr(
                `Đơn ${bookingId} đã đổi sang ${res.data?.checkIn || payload.newCheckIn} → ${res.data?.checkOut || payload.newCheckOut}.`,
                `Booking ${bookingId} moved to ${res.data?.checkIn || payload.newCheckIn} → ${res.data?.checkOut || payload.newCheckOut}.`
            ),
            'success'
        );
        refreshAfterMutation();
        fetchRefundRequests().catch(() => null);
        return res;
    };

    const handleConfirmNoShow = async (bookingId, payload) => {
        const res = await ApiService.markBookingNoShow(bookingId, payload);
        if (!res.ok) {
            addToast(
                tr('Đánh dấu No-Show thất bại', 'No-Show failed'),
                res.message || tr('Không thể cập nhật trạng thái No-Show.', 'Could not mark booking as No-Show.'),
                'danger'
            );
            return res;
        }
        upsertBooking(res.data);
        closeModal();
        addToast(
            tr('Đã đánh dấu Không đến (No-Show)', 'Marked as No-Show'),
            tr(
                `Đơn ${bookingId} đã nhả lịch phòng. Phí giữ lại: ${formatVND(res.data?.cancellationFee || 0)}.`,
                `Booking ${bookingId} released room nights. Retained fee: ${formatVND(res.data?.cancellationFee || 0)}.`
            ),
            'warning'
        );
        refreshAfterMutation();
        fetchRefundRequests().catch(() => null);
        return res;
    };

    const handleReinstateNoShow = (bookingId) => {
        if (!bookingId) return;
        openConfirmDialog({
            title: tr('Khôi phục đơn No-Show?', 'Reinstate No-Show booking?'),
            description: tr(
                `Hệ thống sẽ khóa lại lịch phòng còn lại và hủy các yêu cầu hoàn tiền đang mở của đơn ${bookingId}.`,
                `This will re-lock remaining nights and cancel open refund requests for booking ${bookingId}.`
            ),
            confirmLabel: tr('Khôi phục đơn', 'Reinstate'),
            cancelLabel: tr('Quay lại', 'Go back'),
            tone: 'primary',
            onConfirm: async () => {
                const res = await ApiService.reinstateBookingNoShow(bookingId);
                if (!res.ok) {
                    addToast(
                        tr('Khôi phục thất bại', 'Reinstate failed'),
                        res.message || tr('Phòng có thể đã được đặt lại hoặc quá hạn 24h.', 'Room may be rebooked or past 24h window.'),
                        'danger'
                    );
                    return;
                }
                upsertBooking(res.data);
                addToast(
                    tr('Đã khôi phục đơn', 'Booking reinstated'),
                    tr(`Đơn ${bookingId} đã quay lại trạng thái Chờ check-in.`, `Booking ${bookingId} returned to Pending check-in.`),
                    'success'
                );
                refreshAfterMutation();
                fetchRefundRequests().catch(() => null);
            }
        });
    };

    const handleApproveRefund = async (refundId, payload = {}) => {
        const res = await ApiService.approveRefundRequest(refundId, payload);
        if (!res.ok) {
            addToast(
                tr('Duyệt hoàn tiền thất bại', 'Refund approval failed'),
                res.message || tr('Không thể duyệt yêu cầu hoàn tiền.', 'Could not approve refund.'),
                'danger'
            );
            return res;
        }
        addToast(
            tr('Đã duyệt hoàn tiền', 'Refund approved'),
            tr(`Yêu cầu ${refundId} đã sẵn sàng để kế toán xác nhận chuyển khoản.`, `Refund ${refundId} is ready for payout.`),
            'success'
        );
        await fetchRefundRequests();
        refreshAfterMutation();
        return res;
    };

    const handleCompleteRefund = async (refundId, payload = {}) => {
        const res = await ApiService.completeRefundRequest(refundId, payload);
        if (!res.ok) {
            addToast(
                tr('Chi hoàn tiền thất bại', 'Refund payout failed'),
                res.message || tr('Không thể hoàn tất chi hoàn tiền.', 'Could not complete refund payout.'),
                'danger'
            );
            return res;
        }
        addToast(
            tr('Đã hoàn tất chi hoàn tiền', 'Refund completed'),
            tr(`Yêu cầu ${refundId} đã được ghi nhận dòng tiền chi (OUT) vào sổ quỹ.`, `Refund ${refundId} recorded as outflow in the ledger.`),
            'success'
        );
        await fetchRefundRequests();
        refreshAfterMutation();
        return res;
    };

    const handleRejectRefund = async (refundId, payload = {}) => {
        const res = await ApiService.rejectRefundRequest(refundId, payload);
        if (!res.ok) {
            addToast(
                tr('Từ chối thất bại', 'Rejection failed'),
                res.message || tr('Không thể từ chối yêu cầu hoàn tiền.', 'Could not reject refund request.'),
                'danger'
            );
            return res;
        }
        addToast(
            tr('Đã từ chối yêu cầu hoàn tiền', 'Refund rejected'),
            tr(`Yêu cầu ${refundId} đã được cập nhật trạng thái từ chối.`, `Refund ${refundId} marked as rejected.`),
            'info'
        );
        await fetchRefundRequests();
        refreshAfterMutation();
        return res;
    };

    return {
        refundRequests,
        isLoadingRefunds,
        refundsError,
        fetchRefundRequests,
        resetRefundState,
        handleOpenCancelModal,
        handleOpenRescheduleModal,
        handleOpenNoShowModal,
        handleConfirmCancelWithPolicy,
        handleConfirmReschedule,
        handleConfirmNoShow,
        handleReinstateNoShow,
        handleApproveRefund,
        handleCompleteRefund,
        handleRejectRefund
    };
}
