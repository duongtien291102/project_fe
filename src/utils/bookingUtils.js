/**
 * Tiện ích chuẩn hóa số liệu tài chính của một đơn đặt phòng.
 */

export function getBookingFinancials(booking) {
    const totalAmount = Number(booking?.totalAmount) || 0;
    const paidAmt =
        booking?.paidAmount !== undefined && booking?.paidAmount !== null
            ? Math.max(0, Number(booking.paidAmount) || 0)
            : 0;
    const registeredDep = Math.max(0, Number(booking?.depositAmount) || 0);
    const isPendingDeposit =
        booking?.status === 'Chờ xác nhận thanh toán' ||
        (registeredDep > 0 && registeredDep > paidAmt && booking?.status === 'Đang giữ chỗ');
    const remainingAmt =
        booking?.remainingAmount !== undefined && booking?.remainingAmount !== null
            ? Number(booking.remainingAmount)
            : Math.max(0, totalAmount - paidAmt);

    return { totalAmount, paidAmt, registeredDep, isPendingDeposit, remainingAmt };
}
