/**
 * Nghiệp vụ lễ tân & buồng phòng: check-in, hoàn tất dọn phòng, hủy đơn quản trị,
 * đổi phòng, trả phòng/quyết toán, mô phỏng Saga rollback, sổ quỹ và CRUD phòng.
 */

import { ApiService } from '../models/ApiService.js';
import { createRoomInstance } from '../models/RoomModel.js';
import { formatVND } from '../models/TransactionModel.js';
import { daysBetweenIso, getLocalTodayIso } from '../utils/dateUtils.js';
import { buildSagaSimBookingPayload, buildTransactionRecord, generateUniqueId } from './controllerUtils.js';

export function useFrontDeskController({
    rooms,
    roomsRef,
    setRooms,
    bookings,
    setBookings,
    setTransactions,
    staffUsers,
    activeStaffId,
    currentUser,
    currentUserRef,
    openModal,
    closeModal,
    openConfirmDialog,
    addToast,
    syncLight,
    fetchAvailability,
    fetchFinancialSummary,
    fetchSagas
}) {
    const resolveStaffName = fallback =>
        staffUsers.find(s => s.id === activeStaffId)?.name || currentUser?.name || fallback;

    const syncAndRefresh = async (wait = false) => {
        if (wait) {
            await syncLight();
            await fetchAvailability();
        } else {
            syncLight();
            fetchAvailability();
        }
    };

    const resyncCheckout = async (wait = false) => {
        if (wait) {
            await syncLight();
            await fetchFinancialSummary().catch(() => null);
            await fetchAvailability();
        } else {
            syncLight();
            fetchFinancialSummary().catch(() => null);
            fetchAvailability();
        }
    };

    const handleQuickCheckIn = roomId => {
        const targetRoom = roomId
            ? rooms.find(r => r.id === roomId)
            : (rooms.find(r => r.status === 'Trống') || rooms[0]);
        if (!targetRoom) {
            addToast('Không có phòng khả dụng', 'Hiện không có phòng trống để nhận khách trực tiếp.', 'danger');
            return;
        }
        openModal('booking', { room: targetRoom, isWalkIn: true });
    };

    const handleConfirmCheckIn = async (bookingIdOrRoomId, maybeRoomId) => {
        let targetBooking = bookings.find(b => b.id === bookingIdOrRoomId) || null;
        let targetRoomId = maybeRoomId || targetBooking?.roomId || null;

        if (!targetBooking) {
            targetRoomId = maybeRoomId || bookingIdOrRoomId;
            const today = getLocalTodayIso();
            const candidates = bookings.filter(b => b.roomId === targetRoomId && b.status === 'Chờ check-in');
            if (candidates.length > 0) {
                candidates.sort((a, b) => {
                    const diffA = a.checkIn ? Math.abs(daysBetweenIso(today, a.checkIn)) : Number.MAX_SAFE_INTEGER;
                    const diffB = b.checkIn ? Math.abs(daysBetweenIso(today, b.checkIn)) : Number.MAX_SAFE_INTEGER;
                    return diffA - diffB;
                });
                targetBooking = candidates[0];
            }
        }

        if (targetBooking) {
            if (targetRoomId) {
                setRooms(prev => prev.map(r => (
                    r.id === targetRoomId
                        ? { ...r, status: 'Đang thuê', currentGuest: targetBooking?.customerName || r.currentGuest }
                        : r
                )));
            }
            setBookings(prev => prev.map(b => (b.id === targetBooking.id ? { ...b, status: 'Đã check-in' } : b)));
            const res = await ApiService.updateBookingStatus(targetBooking.id, 'Đã check-in');
            if (!res.ok) {
                addToast('Check-in thất bại', res.message || 'Không thể cập nhật trạng thái check-in.', 'danger');
                await syncAndRefresh(true);
                return res;
            }
            if (res.data && res.data.id) {
                setBookings(prev => prev.map(b => (b.id === res.data.id ? res.data : b)));
            }
        } else if (targetRoomId) {
            const targetRoom = roomsRef.current.find(r => r.id === targetRoomId);
            if (!targetRoom) {
                addToast('Check-in thất bại', `Không tìm thấy thông tin phòng ${targetRoomId}.`, 'danger');
                return { ok: false };
            }
            const savedRoom = await ApiService.saveRoom({ ...targetRoom, status: 'Đang thuê' });
            if (!savedRoom) {
                addToast('Check-in thất bại', 'Không thể cập nhật trạng thái phòng lên máy chủ.', 'danger');
                await syncAndRefresh(true);
                return { ok: false };
            }
            setRooms(prev => prev.map(r => (r.id === savedRoom.id ? savedRoom : r)));
        }

        addToast('Check-in thành công', `Đã giao chìa khóa phòng ${targetRoomId || ''} cho khách.`, 'success');
        syncAndRefresh();
    };

    const handleCompleteCleaning = async roomId => {
        const targetRoom = roomsRef.current.find(r => r.id === roomId);
        if (!targetRoom) return { ok: false };

        const saved = await ApiService.saveRoom({ ...targetRoom, status: 'Trống', currentGuest: null });
        if (!saved) {
            addToast('Cập nhật thất bại', 'Không thể hoàn tất dọn phòng trên máy chủ.', 'danger');
            await syncAndRefresh(true);
            return { ok: false };
        }

        setRooms(prev => prev.map(r => (r.id === saved.id ? saved : r)));
        if (saved.status === 'Đã đặt') {
            addToast(
                'Hoàn tất dọn phòng',
                `Phòng ${roomId} đã dọn xong và tự động chuyển sang Đã đặt cho khách ${saved.currentGuest || ''} hôm nay.`,
                'info'
            );
        } else {
            addToast('Hoàn tất dọn phòng', `Phòng ${roomId} đã sạch sẽ và sẵn sàng đón khách mới!`, 'info');
        }
        syncAndRefresh();
        return { ok: true, data: saved };
    };

    const executeCancelBooking = async bookingId => {
        const b = bookings.find(item => item.id === bookingId);
        if (!b) return;

        setBookings(prev => prev.map(item => (item.id === bookingId ? { ...item, status: 'Đã hủy' } : item)));
        setRooms(prev => prev.map(r => (
            r.id === b.roomId && r.status === 'Đã đặt' ? { ...r, status: 'Trống', currentGuest: null } : r
        )));

        const res = await ApiService.updateBookingStatus(bookingId, 'Đã hủy');
        if (!res.ok) {
            addToast('Hủy đơn thất bại', res.message || 'Không thể hủy đơn trên máy chủ.', 'danger');
            await syncAndRefresh(true);
            return;
        }
        if (res.data && res.data.id) {
            setBookings(prev => prev.map(item => (item.id === res.data.id ? res.data : item)));
        }
        addToast('Đã hủy đơn', `Đơn ${bookingId} đã được hủy bỏ và mở lại phòng trống.`, 'info');
        syncAndRefresh();
    };

    const handleCancelBooking = bookingId => {
        openConfirmDialog({
            title: 'Hủy đơn đặt phòng?',
            description: `Bạn có chắc chắn muốn hủy đơn đặt ${bookingId}? Phòng sẽ được mở lại sau khi xác nhận.`,
            confirmLabel: 'Hủy đơn',
            cancelLabel: 'Quay lại',
            tone: 'danger',
            onConfirm: () => executeCancelBooking(bookingId)
        });
    };

    const handleOpenCheckoutModal = roomId => {
        const room = rooms.find(r => r.id === roomId);
        if (!room) return;
        const booking = bookings.find(b => b.roomId === roomId && b.status === 'Đã check-in') ||
            bookings.find(b => b.roomId === roomId);
        openModal('checkout', { room, booking });
    };

    const handleOpenChangeRoomModal = booking => {
        if (!booking || !booking.id) return;
        openModal('changeRoom', { booking });
    };

    const handleConfirmChangeRoom = async (bookingId, targetRoomId) => {
        const res = await ApiService.changeBookingRoom(bookingId, targetRoomId);
        if (!res.ok) {
            addToast('Đổi phòng thất bại', res.message || 'Không thể chuyển sang phòng đã chọn.', 'danger');
            return res;
        }
        const updated = res.data;
        if (updated && updated.id) {
            setBookings(prev => prev.map(b => (b.id === updated.id ? updated : b)));
        }
        closeModal();
        addToast('Đổi phòng thành công', `Đơn ${bookingId} đã được chuyển sang Phòng ${updated?.roomId || targetRoomId}.`, 'success');
        syncAndRefresh();
        return res;
    };

    const handleFinalizeCheckout = async ({ room, booking, remaining, method, minibar }) => {
        let updatedRoom = { ...room, status: 'Đang dọn', currentGuest: null };

        let savedTx = null;
        if (remaining > 0) {
            savedTx = await ApiService.createTransaction(buildTransactionRecord({
                bookingId: booking ? booking.id : `P-${room.id}`,
                customerName: booking ? booking.customerName : 'Khách Lưu Trú',
                type: `Quyết toán trả phòng ${room.id}`,
                method,
                amount: remaining,
                staff: resolveStaffName('Lễ tân')
            }));
            if (!savedTx) {
                addToast('Trả phòng thất bại', 'Không thể ghi nhận giao dịch quyết toán lên máy chủ. Vui lòng thử lại.', 'danger');
                return { ok: false };
            }
        }

        if (booking) {
            const statusOptions =
                minibar !== undefined && minibar !== null && Number.isFinite(Number(minibar)) && Number(minibar) >= 0
                    ? { minibar: Number(minibar) }
                    : undefined;
            const statusRes = await ApiService.updateBookingStatus(booking.id, 'Đã hoàn thành', statusOptions);
            if (!statusRes.ok) {
                addToast('Trả phòng thất bại', statusRes.message || 'Không thể cập nhật trả phòng trên máy chủ.', 'danger');
                await resyncCheckout(true);
                return statusRes;
            }
            const updatedBooking = statusRes.data && statusRes.data.id
                ? statusRes.data
                : { ...booking, status: 'Đã hoàn thành', paidAmount: booking.totalAmount, remainingAmount: 0 };
            setBookings(prev => prev.map(b => (b.id === updatedBooking.id ? updatedBooking : b)));
        } else {
            const savedRoom = await ApiService.saveRoom({ ...room, status: 'Đang dọn', currentGuest: null });
            if (!savedRoom) {
                addToast('Trả phòng thất bại', 'Không thể cập nhật trạng thái phòng sang Đang dọn trên máy chủ.', 'danger');
                await resyncCheckout(true);
                return { ok: false };
            }
            updatedRoom = savedRoom;
        }

        setRooms(prev => prev.map(r => (r.id === updatedRoom.id ? updatedRoom : r)));
        if (savedTx) {
            setTransactions(prev => [savedTx, ...prev.filter(t => t.id !== savedTx.id)]);
        }

        closeModal();
        addToast('Quyết toán hoàn tất!', `Phòng ${room.id} đã thu đủ tiền qua ${method} và chuyển sang buồng phòng dọn dẹp.`, 'success');
        resyncCheckout();
        return { ok: true };
    };

    const handleSimulateSagaRollback = async room => {
        const targetRoom = room || roomsRef.current[0];
        if (!targetRoom) {
            addToast('Không thể mô phỏng Saga', 'Hệ thống chưa có phòng nào để chạy thử nghiệm.', 'danger');
            return { ok: false };
        }

        const res = await ApiService.createBooking(
            buildSagaSimBookingPayload(targetRoom, currentUserRef.current),
            {
                idempotencyKey: generateUniqueId('SIM-IDEMP'),
                simulatePaymentFailure: true
            }
        );

        await Promise.all([fetchSagas(), fetchAvailability()]);

        if (!res.ok) {
            addToast(
                'Đã kích hoạt Saga Compensation!',
                res.message || 'Thanh toán mô phỏng thất bại — hệ thống đã tự động bù trừ và giải phóng đêm phòng.',
                'warning'
            );
        } else {
            addToast('Mô phỏng Saga hoàn tất', 'Đã ghi nhận Saga mới trong hệ thống.', 'info');
        }
        return res;
    };

    const handleCreateManualTx = async txPayload => {
        const resolvedBookingId =
            txPayload.bookingId && String(txPayload.bookingId).trim()
                ? String(txPayload.bookingId).trim()
                : 'THU-LE';
        const resolvedCategory = txPayload.category === 'SERVICE' ? 'SERVICE' : 'ROOM';
        const saved = await ApiService.createTransaction(buildTransactionRecord({
            bookingId: resolvedBookingId,
            customerName: txPayload.customerName,
            type: txPayload.reason,
            category: resolvedCategory,
            method: txPayload.method,
            amount: txPayload.amount,
            staff: resolveStaffName('Thủ quỹ')
        }));
        if (!saved) {
            addToast('Ghi nhận giao dịch thất bại', 'Không thể lưu giao dịch thủ công lên máy chủ. Vui lòng thử lại.', 'danger');
            return { ok: false };
        }

        setTransactions(prev => [saved, ...prev.filter(t => t.id !== saved.id)]);
        closeModal();
        addToast(
            'Thu tiền thành công',
            `Đã ghi nhận +${formatVND(txPayload.amount)} từ ${txPayload.customerName} (${resolvedCategory === 'SERVICE' ? 'Dịch vụ / Minibar' : 'Tiền phòng / Phụ thu'}) vào sổ quỹ.`,
            'success'
        );
        fetchFinancialSummary().catch(() => null);
        syncLight();
        return { ok: true, data: saved };
    };

    const handleConfirmTransaction = async txId => {
        const res = await ApiService.confirmTransaction(txId);
        if (!res.ok) {
            addToast('Xác nhận thất bại', res.message || 'Không thể xác nhận giao dịch.', 'danger');
            return;
        }
        await syncLight();
        fetchAvailability();
        addToast(
            'Đã xác nhận nhận tiền cọc',
            'Giao dịch VietQR đã được duyệt và trừ vào số tiền còn lại của đơn đặt phòng.',
            'success'
        );
    };

    const handleCreateRoom = async roomPayload => {
        if (rooms.some(r => r.id === roomPayload.id)) {
            addToast('Lỗi số phòng', `Phòng số ${roomPayload.id} đã tồn tại trong hệ thống.`, 'danger');
            return { ok: false };
        }
        const saved = await ApiService.saveRoom(createRoomInstance(roomPayload));
        if (!saved) {
            addToast('Thêm phòng thất bại', 'Không thể lưu thông tin phòng mới lên máy chủ.', 'danger');
            return { ok: false };
        }
        setRooms(prev => [...prev.filter(r => r.id !== saved.id), saved]);
        closeModal();
        addToast('Thêm phòng thành công', `Đã kích hoạt phòng ${saved.id || roomPayload.id} trên toàn hệ thống.`, 'success');
        syncAndRefresh();
        return { ok: true, data: saved };
    };

    const handleUpdateRoom = async roomPayload => {
        if (!roomPayload?.id) {
            addToast('Lỗi cập nhật phòng', 'Thiếu mã phòng cần cập nhật.', 'danger');
            return { ok: false };
        }
        const existing = roomsRef.current.find(r => r.id === roomPayload.id);
        const saved = await ApiService.saveRoom({
            ...(existing || {}),
            ...roomPayload,
            id: String(roomPayload.id).trim(),
            price: roomPayload.price !== undefined ? Number(roomPayload.price) || 0 : (existing?.price ?? 0),
            maxGuests: roomPayload.maxGuests !== undefined ? Number(roomPayload.maxGuests) || 2 : (existing?.maxGuests ?? 2)
        });
        if (!saved) {
            addToast('Cập nhật phòng thất bại', 'Không thể lưu thay đổi thông tin phòng lên máy chủ.', 'danger');
            return { ok: false };
        }
        setRooms(prev => prev.map(r => (r.id === saved.id ? saved : r)));
        closeModal();
        addToast('Cập nhật phòng thành công', `Đã cập nhật thông tin phòng ${saved.id}.`, 'success');
        syncAndRefresh();
        return { ok: true, data: saved };
    };

    const handleDeleteRoom = async roomId => {
        if (!roomId) return { ok: false };
        const ok = await ApiService.deleteRoom(roomId);
        if (!ok) {
            addToast('Xóa phòng thất bại', `Không thể xóa phòng ${roomId} trên máy chủ.`, 'danger');
            return { ok: false };
        }
        setRooms(prev => prev.filter(r => r.id !== roomId));
        addToast('Đã xóa phòng', `Phòng ${roomId} đã được gỡ khỏi danh mục.`, 'info');
        syncAndRefresh();
        return { ok: true };
    };

    return {
        handleQuickCheckIn,
        handleConfirmCheckIn,
        handleCompleteCleaning,
        handleCancelBooking,
        handleOpenCheckoutModal,
        handleOpenChangeRoomModal,
        handleConfirmChangeRoom,
        handleFinalizeCheckout,
        handleSimulateSagaRollback,
        handleCreateManualTx,
        handleConfirmTransaction,
        handleCreateRoom,
        handleUpdateRoom,
        handleDeleteRoom
    };
}
