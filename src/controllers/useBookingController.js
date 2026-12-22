/**
 * Quản lý luồng đặt phòng khách & walk-in, giữ chỗ / xác nhận VietQR,
 * hủy đơn giữ chỗ, hủy đơn khách, mở lại QR và đăng ký danh sách chờ.
 */

import { ApiService } from '../models/ApiService.js';
import { formatVND } from '../models/TransactionModel.js';
import { formatDateVi, getLocalTodayIso } from '../utils/dateUtils.js';
import { buildTransactionRecord, generateUniqueId } from './controllerUtils.js';
import { tr } from '../i18n/localeStore.js';
import { validateBookingDates } from '../utils/validationUtils.js';

export function useBookingController({
    currentUser,
    currentUserRef,
    staffUsers,
    activeStaffId,
    searchParams,
    setSearchParams,
    pendingBookingPayment,
    setPendingBookingPayment,
    pendingBookingPaymentRef,
    knownBookingIdsRef,
    knownTxIdsRef,
    activeModalRef,
    setBookings,
    setTransactions,
    openModal,
    closeModal,
    addToast,
    syncLight,
    fetchAvailability,
    refreshBookingsList
}) {
    const syncAndRefresh = async (wait = false) => {
        const p = syncLight();
        if (wait) {
            await p;
            await fetchAvailability();
        } else {
            fetchAvailability();
        }
    };

    const buildQrPaymentInfo = (booking, extras = {}) => ({
        booking,
        amount: extras.amount ?? booking.depositAmount ?? 0,
        bookingId: booking.id,
        customerName: booking.customerName || extras.customerName || currentUserRef.current?.name || '',
        holdExpiresAt: booking.holdExpiresAt || null,
        sagaId: booking.sagaId || null,
        ...(extras.holdMessage !== undefined ? { holdMessage: extras.holdMessage } : {})
    });

    const clearPendingIfMatches = targetId => {
        const pending = pendingBookingPaymentRef.current || pendingBookingPayment;
        if (pending && (pending.bookingId === targetId || pending.booking?.id === targetId)) {
            setPendingBookingPayment(null);
        }
    };

    const handleRegisterWaitlist = async ({ roomId, checkIn, checkOut }) => {
        if (!currentUser) {
            addToast(
                tr('Yêu cầu đăng nhập', 'Sign-in required'),
                tr('Vui lòng đăng nhập để đăng ký danh sách chờ.', 'Please sign in to join the waitlist.'),
                'info'
            );
            openModal('auth');
            return { ok: false };
        }
        const dateCheck = validateBookingDates(checkIn, checkOut, { allowPast: false });
        if (dateCheck.hasError) {
            addToast(
                tr('Ngày không hợp lệ', 'Invalid dates'),
                dateCheck.checkInError || dateCheck.checkOutError,
                'warning'
            );
            return { ok: false };
        }
        const res = await ApiService.registerWaitlist({ roomId, checkIn, checkOut });
        if (!res.ok) {
            addToast(
                tr('Đăng ký danh sách chờ thất bại', 'Waitlist registration failed'),
                res.message || tr('Không thể đăng ký danh sách chờ.', 'Could not join the waitlist.'),
                'danger'
            );
            return res;
        }
        addToast(
            tr('Đã vào danh sách chờ', 'Added to waitlist'),
            tr(
                `Quý khách sẽ nhận ưu tiên 10 phút khi Phòng ${roomId} (${formatDateVi(checkIn)} → ${formatDateVi(checkOut)}) có chỗ trống.`,
                `You will get 10-minute priority booking when Room ${roomId} (${formatDateVi(checkIn)} → ${formatDateVi(checkOut)}) becomes available.`
            ),
            'success'
        );
        return res;
    };

    const handleBookRoomClick = (room, options = {}) => {
        if (!currentUser) {
            addToast(
                tr('Yêu cầu đăng nhập', 'Sign-in required'),
                tr(
                    'Vui lòng đăng nhập hoặc đăng ký kèm CCCD để đặt phòng.',
                    'Please sign in or register with your ID to book a room.'
                ),
                'info'
            );
            openModal('auth');
            return;
        }
        openModal('booking', {
            room,
            isWalkIn: Boolean(options.isWalkIn),
            initialCheckIn: options.checkIn || searchParams.checkIn,
            initialCheckOut: options.checkOut || searchParams.checkOut,
            guests: options.guests || searchParams.guests
        });
    };

    const handleStartBookingFromDetail = (room, options = {}) => {
        const nextCheckIn = options.checkIn || searchParams.checkIn;
        const nextCheckOut = options.checkOut || searchParams.checkOut;
        const nextGuests = options.guests || searchParams.guests;

        if (
            nextCheckIn !== searchParams.checkIn ||
            nextCheckOut !== searchParams.checkOut ||
            String(nextGuests) !== String(searchParams.guests)
        ) {
            setSearchParams({
                ...searchParams,
                checkIn: nextCheckIn,
                checkOut: nextCheckOut,
                guests: String(nextGuests)
            });
        }

        handleBookRoomClick(room, {
            ...options,
            checkIn: nextCheckIn,
            checkOut: nextCheckOut,
            guests: nextGuests
        });
    };

    const handleSubmitBooking = async bookingPayload => {
        const {
            room, customerName, phone, cccd, dob, cccdDate, cccdPlace, cccdFront, cccdBack,
            checkIn, checkOut, nights, guestCount, addons, grandTotal, depositNeeded,
            paymentMethod, paymentPlan, isWalkIn, idempotencyKey: providedIdempotencyKey
        } = bookingPayload;

        const bookingId = generateUniqueId('BK');
        const idempotencyKey = providedIdempotencyKey || generateUniqueId('IDEMP');
        const bookingStatus = isWalkIn ? 'Đã check-in' : 'Chờ check-in';
        const normalizedDeposit = Number(depositNeeded || 0);
        const resolvedPaymentPlan = paymentPlan || (
            normalizedDeposit <= 0
                ? 'PAY_AT_HOTEL'
                : normalizedDeposit >= Number(grandTotal || 0)
                    ? 'PREPAID_100'
                    : 'DEPOSIT_50'
        );
        const resolvedDepositMethod = !isWalkIn && normalizedDeposit <= 0
            ? 'Thanh toán tại khách sạn'
            : paymentMethod;
        const isDeferredDeposit = !isWalkIn && (
            resolvedDepositMethod === 'Tiền mặt' ||
            resolvedDepositMethod === 'Thanh toán tại khách sạn' ||
            (resolvedDepositMethod === 'VietQR' && normalizedDeposit > 0)
        );
        const paidAmount = isDeferredDeposit ? 0 : normalizedDeposit;

        const newBooking = {
            id: bookingId,
            userId: !isWalkIn ? (currentUser?.id || null) : null,
            username: !isWalkIn ? (currentUser?.username || null) : null,
            customerName, phone, cccd, dob,
            cccdDate: cccdDate || (!isWalkIn ? (currentUser?.cccdDate || '') : ''),
            cccdPlace: cccdPlace || (!isWalkIn ? (currentUser?.cccdPlace || '') : ''),
            cccdFront: cccdFront || (!isWalkIn ? (currentUser?.cccdFront || '') : ''),
            cccdBack: cccdBack || (!isWalkIn ? (currentUser?.cccdBack || '') : ''),
            roomId: room.id, roomName: room.name, checkIn, checkOut, nights,
            guestCount: guestCount != null && Number.isFinite(Number(guestCount)) ? Number(guestCount) : null,
            addons, minibar: 0, depositMethod: resolvedDepositMethod,
            depositAmount: normalizedDeposit, paymentPlan: resolvedPaymentPlan,
            ...(isWalkIn ? { totalAmount: grandTotal, paidAmount, remainingAmount: grandTotal - paidAmount, status: bookingStatus } : {}),
            createdAt: getLocalTodayIso()
        };

        const res = await ApiService.createBooking(newBooking, {
            idempotencyKey,
            captchaToken: bookingPayload.captchaToken || null
        });
        if (!res.ok) {
            if (res.status === 409) {
                addToast(
                    tr('Trùng lịch đặt phòng', 'Booking date conflict'),
                    res.message || tr('Phòng đã được đặt hoặc giữ chỗ trong khoảng ngày này.', 'This room is already booked or held for the selected dates.'),
                    'danger'
                );
                fetchAvailability();
                return { ok: false, status: 409, message: res.message, conflict: res.conflict };
            }
            addToast(
                tr('Đặt phòng thất bại', 'Booking failed'),
                res.message || tr('Không thể tạo đơn đặt phòng.', 'Could not create the reservation.'),
                'danger'
            );
            return { ok: false, status: res.status, message: res.message };
        }

        const created = res.data || newBooking;
        if (created.id) {
            knownBookingIdsRef.current.add(created.id);
        }
        setBookings(prev => [created, ...prev.filter(b => b.id !== created.id)]);

        if (created.status === 'Đang giữ chỗ' && Number(created.depositAmount || 0) > 0) {
            const paymentInfo = buildQrPaymentInfo(created, {
                amount: created.depositAmount ?? depositNeeded,
                customerName: created.customerName || customerName,
                holdMessage: res.message || ''
            });
            setPendingBookingPayment(paymentInfo);
            closeModal();
            openModal('qrPayment', paymentInfo);
            addToast(
                tr('Đã giữ chỗ tạm thời', 'Room temporarily held'),
                res.message || tr('Vui lòng hoàn tất thanh toán VietQR trước khi hết thời gian giữ chỗ.', 'Please complete VietQR payment before the hold expires.'),
                'info'
            );
            fetchAvailability();
            return { ok: true, booking: created };
        }

        if (isWalkIn && normalizedDeposit > 0) {
            const newTx = buildTransactionRecord({
                bookingId: created.id || bookingId,
                customerName,
                type: `Thu cọc trực tiếp phòng ${room.id}`,
                method: resolvedDepositMethod,
                amount: normalizedDeposit,
                staff: staffUsers.find(s => s.id === activeStaffId)?.name || currentUser?.name || 'Nhân viên lễ tân'
            });
            setTransactions(prev => [newTx, ...prev]);
            try {
                await ApiService.createTransaction(newTx);
            } catch (err) {
                if (import.meta.env.DEV) {
                    console.warn('[useHotelController] Lỗi ghi tx walk-in lên Atlas:', err);
                }
            }
        }

        closeModal();
        const isNoDepositConfirmed =
            created.status === 'Chờ check-in' && Number(created.depositAmount || 0) === 0;
        addToast(
            created.status === 'Đã check-in'
                ? tr('Check-in hoàn tất!', 'Check-in completed!')
                : tr('Đặt phòng thành công!', 'Booking confirmed!'),
            isNoDepositConfirmed
                ? tr(
                      `Mã đơn: ${created.id}. Không cần đặt cọc — quý khách thanh toán khi trả phòng.`,
                      `Booking code: ${created.id}. No deposit required — pay at check-out.`
                  )
                : tr(
                      `Mã đơn: ${created.id}. Định danh CCCD đã hoàn tất.`,
                      `Booking code: ${created.id}. Identity profile verified.`
                  ),
            'success'
        );
        syncAndRefresh();
        return { ok: true, booking: created };
    };

    const handleConfirmQrPaid = async () => {
        const currentPending = pendingBookingPaymentRef.current || pendingBookingPayment;
        if (!currentPending) {
            return { ok: false, message: tr('Không tìm thấy đơn giữ chỗ cần xác nhận.', 'No held booking found to confirm.') };
        }

        const bookingObj = currentPending.booking || currentPending;
        const targetBookingId = currentPending.bookingId || bookingObj.id;
        const depositAmt = currentPending.amount ?? bookingObj.depositAmount ?? 0;
        const customerName = currentPending.customerName || bookingObj.customerName || currentUserRef.current?.name || '';

        // Chế độ QR giả lập khi đơn không ở trạng thái Saga giữ chỗ
        if (bookingObj.status !== 'Đang giữ chỗ') {
            setPendingBookingPayment(null);
            closeModal();
            addToast(
                tr('Đặt phòng thành công!', 'Booking submitted!'),
                tr(
                    `Đã ghi nhận thông báo chuyển khoản ${formatVND(depositAmt)} qua VietQR (giả lập — chờ lễ tân xác nhận).`,
                    `Recorded VietQR transfer notice of ${formatVND(depositAmt)} (awaiting front desk verification).`
                ),
                'success'
            );
            syncAndRefresh();
            return { ok: true, simulated: true };
        }

        const now = new Date();
        const res = await ApiService.confirmBookingPayment(targetBookingId, {
            customerName,
            type: `Đặt cọc phòng (${formatVND(depositAmt)})`,
            method: 'VietQR',
            amount: depositAmt,
            date: now.toLocaleString('vi-VN'),
            year: now.getFullYear(),
            month: now.getMonth() + 1
        });
        if (!res.ok) {
            addToast(
                tr('Xác nhận thanh toán thất bại', 'Payment confirmation failed'),
                res.message || tr('Thời gian giữ chỗ có thể đã hết hạn hoặc đơn đã bị hủy.', 'The hold may have expired or the booking was cancelled.'),
                'danger'
            );
            setPendingBookingPayment(null);
            closeModal();
            await syncAndRefresh(true);
            return { ok: false, status: res.status, message: res.message };
        }

        const updatedBooking = res.data?.booking;
        const createdTx = res.data?.transaction;

        if (updatedBooking && updatedBooking.id) {
            knownBookingIdsRef.current.add(updatedBooking.id);
            setBookings(prev => {
                const exists = prev.some(b => b.id === updatedBooking.id);
                return exists
                    ? prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b))
                    : [updatedBooking, ...prev];
            });
        }
        if (createdTx && createdTx.id) {
            knownTxIdsRef.current.add(createdTx.id);
            setTransactions(prev => [createdTx, ...prev.filter(t => t.id !== createdTx.id)]);
        }

        setPendingBookingPayment(null);
        closeModal();
        addToast(
            tr('Đặt phòng thành công!', 'Booking submitted!'),
            tr(
                `Đã ghi nhận thông báo chuyển khoản ${formatVND(depositAmt)} qua VietQR (đang chờ lễ tân xác nhận).`,
                `Recorded VietQR transfer notice of ${formatVND(depositAmt)} (awaiting front desk confirmation).`
            ),
            'info'
        );
        syncAndRefresh();
        return { ok: true, data: res.data };
    };

    const handleCancelHeldBooking = async bookingId => {
        const currentPending = pendingBookingPaymentRef.current || pendingBookingPayment;
        const targetId = bookingId || currentPending?.bookingId || currentPending?.booking?.id;
        if (!targetId) return { ok: false };

        const res = await ApiService.updateBookingStatus(targetId, 'Đã hủy');
        if (!res.ok) {
            if (res.status === 409) {
                addToast(
                    tr('Trạng thái đơn đã thay đổi', 'Booking status changed'),
                    res.message || tr('Đơn giữ chỗ đã hết hạn hoặc được hủy trước đó. Đang cập nhật lại danh sách.', 'This hold expired or was cancelled earlier. Refreshing list.'),
                    'warning'
                );
                clearPendingIfMatches(targetId);
                if (activeModalRef.current === 'qrPayment') {
                    closeModal();
                }
            } else if (res.status !== 401) {
                addToast(
                    tr('Không thể hủy giữ chỗ', 'Could not cancel hold'),
                    res.message || tr('Vui lòng thử lại sau.', 'Please try again later.'),
                    'danger'
                );
            }
            if (res.status && res.status !== 401) {
                await refreshBookingsList();
                fetchAvailability();
            }
            return res;
        }

        const updatedBooking = res.data;
        setBookings(prev =>
            prev.map(item => (item.id === targetId ? (updatedBooking || { ...item, status: 'Đã hủy' }) : item))
        );
        clearPendingIfMatches(targetId);
        if (activeModalRef.current === 'qrPayment') {
            closeModal();
        }
        addToast(
            tr('Đã nhả phòng giữ chỗ', 'Room hold released'),
            tr(
                `Đơn ${targetId} đã được hủy và mở lại phòng trống.`,
                `Booking ${targetId} was cancelled and the room is available again.`
            ),
            'info'
        );
        syncAndRefresh();
        return res;
    };

    const handleResumeHeldBookingQr = booking => {
        if (!booking || !booking.id) return;
        const paymentInfo = buildQrPaymentInfo(booking);
        setPendingBookingPayment(paymentInfo);
        openModal('qrPayment', paymentInfo);
    };

    const handleCustomerCancelBooking = async bookingId => {
        if (!bookingId) return { ok: false };
        const res = await ApiService.updateBookingStatus(bookingId, 'Đã hủy');
        if (!res.ok) {
            if (res.status === 409) {
                addToast(
                    tr('Trạng thái đơn đã thay đổi', 'Booking status changed'),
                    res.message || tr('Đơn đặt phòng đã bị hủy hoặc thay đổi trạng thái trước đó. Đang cập nhật lại danh sách.', 'This booking was cancelled or changed earlier. Refreshing list.'),
                    'warning'
                );
            } else if (res.status !== 401) {
                addToast(
                    tr('Không thể hủy đơn', 'Could not cancel booking'),
                    res.message || tr('Không thể hủy đơn đặt phòng này.', 'Unable to cancel this booking.'),
                    'danger'
                );
            }
            if (res.status && res.status !== 401) {
                await refreshBookingsList();
                fetchAvailability();
            }
            return res;
        }

        const updatedBooking = res.data;
        setBookings(prev =>
            prev.map(item => (item.id === bookingId ? (updatedBooking || { ...item, status: 'Đã hủy' }) : item))
        );
        clearPendingIfMatches(bookingId);
        addToast(
            tr('Đã hủy đơn đặt phòng', 'Booking cancelled'),
            tr(
                `Đơn ${bookingId} đã được hủy và giải phóng lịch phòng.`,
                `Booking ${bookingId} has been cancelled and dates released.`
            ),
            'info'
        );
        syncAndRefresh();
        return res;
    };

    return {
        handleRegisterWaitlist,
        handleBookRoomClick,
        handleStartBookingFromDetail,
        handleSubmitBooking,
        handleConfirmQrPaid,
        handleCancelHeldBooking,
        handleResumeHeldBookingQr,
        handleCustomerCancelBooking
    };
}
