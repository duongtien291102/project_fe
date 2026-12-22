/**
 * Thin dispatcher cho toàn bộ 12 hộp thoại tương tác của hệ thống.
 */

import React from 'react';
import AuthModal from './AuthModal.jsx';
import CustomerProfileModal from './CustomerProfileModal.jsx';
import BookingModal from './BookingModal.jsx';
import QrPaymentModal from './QrPaymentModal.jsx';
import MyBookingsModal from './MyBookingsModal.jsx';
import AdminCccdViewModal from './AdminCccdViewModal.jsx';
import CustomerDetailModal from './CustomerDetailModal.jsx';
import NewRoomModal from './NewRoomModal.jsx';
import CheckoutModal from './CheckoutModal.jsx';
import ManualTxModal from './ManualTxModal.jsx';
import StaffModal from './StaffModal.jsx';
import NewRoleModal from './NewRoleModal.jsx';
import ChangeRoomModal from './ChangeRoomModal.jsx';
import CancelBookingModal from './CancelBookingModal.jsx';
import RescheduleBookingModal from './RescheduleBookingModal.jsx';
import NoShowModal from './NoShowModal.jsx';

export default function ModalsView({
    activeModal,
    modalData,
    onCloseModal,
    currentUser,
    onLoginSuccess,
    onRegisterSuccess,
    onRefreshProfile,
    onUpdateProfileSuccess,
    onSubmitBooking,
    onRegisterWaitlist,
    onConfirmQrPaid,
    onCancelHold,
    onCancelCustomerBooking,
    onResumeQrPayment,
    onFinalizeCheckout,
    onCreateManualTx,
    onCreateRoom,
    onUpdateRoom,
    onSaveStaff,
    onCreateRole,
    onConfirmChangeRoom,
    onOpenCancelModal,
    onConfirmCancelWithPolicy,
    onOpenRescheduleModal,
    onConfirmReschedule,
    onConfirmNoShow,
    onReturnToMyBookings,
    bookings,
    bookingsError = false,
    onRetryBookings,
    transactions = [],
    rooms,
    rolesConfig,
    staffUsers = [],
    checkPermission,
    isSysAdminUser = false,
    addToast,
    onCustomerUpdated,
    initialCheckIn,
    initialCheckOut,
    initialGuests,
}) {
    if (!activeModal) return null;

    return (
        <>
            {activeModal === 'auth' && (
                <AuthModal
                    isOpen
                    onClose={onCloseModal}
                    onLoginSuccess={onLoginSuccess}
                    onRegisterSuccess={onRegisterSuccess}
                />
            )}

            {activeModal === 'customerProfile' && (
                <CustomerProfileModal
                    isOpen
                    currentUser={currentUser}
                    onClose={onCloseModal}
                    onRefreshProfile={onRefreshProfile}
                    onUpdateProfileSuccess={onUpdateProfileSuccess}
                />
            )}

            {activeModal === 'adminCccdView' && (
                <AdminCccdViewModal
                    isOpen
                    booking={modalData?.booking || modalData}
                    customerProfile={modalData?.user || modalData?.customerProfile || null}
                    bookings={bookings}
                    currentUser={currentUser}
                    onClose={onCloseModal}
                />
            )}

            {activeModal === 'customerDetail' && (
                <CustomerDetailModal
                    isOpen
                    customerId={modalData?.customerId || null}
                    checkPermission={checkPermission}
                    isSysAdminUser={isSysAdminUser}
                    currentUser={currentUser}
                    onClose={onCloseModal}
                    onCustomerUpdated={onCustomerUpdated}
                    addToast={addToast}
                />
            )}

            {activeModal === 'booking' && (
                <BookingModal
                    isOpen
                    room={modalData?.room}
                    rooms={rooms}
                    isWalkIn={modalData?.isWalkIn}
                    currentUser={currentUser}
                    initialCheckIn={modalData?.initialCheckIn ?? initialCheckIn}
                    initialCheckOut={modalData?.initialCheckOut ?? initialCheckOut}
                    initialGuests={modalData?.guests ?? modalData?.initialGuests ?? initialGuests}
                    onClose={onCloseModal}
                    onSubmitBooking={onSubmitBooking}
                    onRegisterWaitlist={onRegisterWaitlist}
                />
            )}

            {activeModal === 'qrPayment' && (
                <QrPaymentModal
                    isOpen
                    paymentData={modalData}
                    onClose={onCloseModal}
                    onConfirmQrPaid={onConfirmQrPaid}
                    onCancelHold={onCancelHold}
                />
            )}

            {activeModal === 'checkout' && (
                <CheckoutModal
                    isOpen
                    room={modalData?.room}
                    booking={modalData?.booking}
                    transactions={transactions}
                    onClose={onCloseModal}
                    onFinalizeCheckout={onFinalizeCheckout}
                />
            )}

            {activeModal === 'manualTx' && (
                <ManualTxModal
                    isOpen
                    bookings={bookings}
                    onClose={onCloseModal}
                    onCreateManualTx={onCreateManualTx}
                />
            )}

            {activeModal === 'myBookings' && (
                <MyBookingsModal
                    isOpen
                    currentUser={currentUser}
                    bookings={bookings}
                    error={bookingsError}
                    onRetry={onRetryBookings}
                    onClose={onCloseModal}
                    onCancelCustomerBooking={onCancelCustomerBooking}
                    onRequestCancelPolicy={b => onOpenCancelModal?.(b, { isStaff: false, returnTo: 'myBookings' })}
                    onRequestReschedule={b => onOpenRescheduleModal?.(b, { isStaff: false, returnTo: 'myBookings' })}
                    onResumeQrPayment={onResumeQrPayment}
                />
            )}

            {activeModal === 'newRoom' && (
                <NewRoomModal
                    isOpen
                    roomToEdit={modalData?.room || null}
                    existingRooms={rooms}
                    onClose={onCloseModal}
                    onCreateRoom={onCreateRoom}
                    onUpdateRoom={onUpdateRoom}
                />
            )}

            {activeModal === 'staff' && (
                <StaffModal
                    isOpen
                    staffToEdit={modalData?.staff}
                    rolesConfig={rolesConfig}
                    staffUsers={staffUsers}
                    currentUser={currentUser}
                    onClose={onCloseModal}
                    onSaveStaff={onSaveStaff}
                />
            )}

            {activeModal === 'newRole' && (
                <NewRoleModal
                    isOpen
                    rolesConfig={rolesConfig}
                    onClose={onCloseModal}
                    onCreateRole={onCreateRole}
                />
            )}

            {activeModal === 'changeRoom' && (
                <ChangeRoomModal
                    isOpen
                    booking={modalData?.booking}
                    rooms={rooms}
                    bookings={bookings}
                    onClose={onCloseModal}
                    onConfirmChangeRoom={onConfirmChangeRoom}
                />
            )}

            {activeModal === 'cancelBooking' && (
                <CancelBookingModal
                    isOpen
                    booking={modalData?.booking}
                    isStaff={Boolean(modalData?.isStaff)}
                    canOverrideFee={Boolean(checkPermission?.('approve_refund') || isSysAdminUser)}
                    returnTo={modalData?.returnTo || null}
                    onClose={(returnTo) => returnTo === 'myBookings' ? onReturnToMyBookings?.() : onCloseModal?.()}
                    onConfirmCancel={onConfirmCancelWithPolicy}
                />
            )}

            {activeModal === 'rescheduleBooking' && (
                <RescheduleBookingModal
                    isOpen
                    booking={modalData?.booking}
                    rooms={rooms}
                    isStaff={Boolean(modalData?.isStaff)}
                    returnTo={modalData?.returnTo || null}
                    onClose={(returnTo) => returnTo === 'myBookings' ? onReturnToMyBookings?.() : onCloseModal?.()}
                    onConfirmReschedule={onConfirmReschedule}
                />
            )}

            {activeModal === 'noShow' && (
                <NoShowModal
                    isOpen
                    booking={modalData?.booking}
                    canOverrideFee={Boolean(checkPermission?.('approve_refund') || isSysAdminUser)}
                    onClose={onCloseModal}
                    onConfirmNoShow={onConfirmNoShow}
                />
            )}
        </>
    );
}
