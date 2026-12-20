/**
 * ============================================================================
 * VIEW: ModalsView
 * ============================================================================
 * Thin dispatcher cho toàn bộ 12 hộp thoại tương tác của hệ thống.
 */

import React from 'react';
import AuthModal from './AuthModal.jsx';
import CustomerProfileModal from './CustomerProfileModal.jsx';
import RoomDetailModal from './RoomDetailModal.jsx';
import BookingModal from './BookingModal.jsx';
import QrPaymentModal from './QrPaymentModal.jsx';
import MyBookingsModal from './MyBookingsModal.jsx';
import AdminCccdViewModal from './AdminCccdViewModal.jsx';
import NewRoomModal from './NewRoomModal.jsx';
import CheckoutModal from './CheckoutModal.jsx';
import ManualTxModal from './ManualTxModal.jsx';
import StaffModal from './StaffModal.jsx';
import NewRoleModal from './NewRoleModal.jsx';
import ChangeRoomModal from './ChangeRoomModal.jsx';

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
    bookings,
    transactions = [],
    rooms,
    availabilityRooms,
    searchParams,
    rolesConfig,
    initialCheckIn,
    initialCheckOut,
    initialGuests,
    onBookRoom,
    onApplySuggestedDates,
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

            {activeModal === 'roomDetail' && (
                <RoomDetailModal
                    isOpen
                    room={modalData?.room}
                    rooms={rooms}
                    availabilityRooms={availabilityRooms}
                    searchParams={searchParams}
                    onBookRoom={onBookRoom}
                    onApplySuggestedDates={onApplySuggestedDates}
                    onClose={onCloseModal}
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
                    onClose={onCloseModal}
                    onCancelCustomerBooking={onCancelCustomerBooking}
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
                    onClose={onCloseModal}
                    onSaveStaff={onSaveStaff}
                />
            )}

            {activeModal === 'newRole' && (
                <NewRoleModal
                    isOpen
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
        </>
    );
}
