/**
 * Tuân thủ nghiêm ngặt mô hình kiến trúc MVC (Model - View - Controller).
 * App.jsx đóng vai trò kết nối bộ điều khiển useHotelController với các View hiển thị:
 * - Landing Page Views: Navbar, Hero, LandingRooms, AmenitiesBento, Footer
 * - Admin Panel Views: Sidebar, Topbar, Dashboard, Rooms, Bookings, SagaMonitor, Ledger, Staff, Permissions
 * - Interactive Dialogs: ModalsView (dispatcher cho 12 modal đã tách file)
 * - Feedback View: ToastView
 */

import React from 'react';
import { useHotelController, ADMIN_TAB_TITLES } from './controllers/useHotelController.js';
import { PERMISSION_GROUPS } from './models/UserModel.js';

// Views
import ToastView from './views/common/ToastView.jsx';
import NavbarView from './views/landing/NavbarView.jsx';
import HeroView from './views/landing/HeroView.jsx';
import LandingRoomsView from './views/landing/LandingRoomsView.jsx';
import RoomDetailView from './views/landing/RoomDetailView.jsx';
import PolicyDetailView from './views/landing/PolicyDetailView.jsx';
import AmenitiesBentoView from './views/landing/AmenitiesBentoView.jsx';
import FooterView from './views/landing/FooterView.jsx';

import AdminSidebarView from './views/admin/AdminSidebarView.jsx';
import AdminTopbarView from './views/admin/AdminTopbarView.jsx';
import DashboardView from './views/admin/DashboardView.jsx';
import RoomsView from './views/admin/RoomsView.jsx';
import BookingsView from './views/admin/BookingsView.jsx';
import SagaMonitorView from './views/admin/SagaMonitorView.jsx';
import LedgerView from './views/admin/LedgerView.jsx';
import StaffView from './views/admin/StaffView.jsx';
import PermissionsView from './views/admin/PermissionsView.jsx';
import AuditLogsView from './views/admin/AuditLogsView.jsx';
import ModalsView from './views/modals/ModalsView.jsx';
import { ConfirmDialog } from './components/ui/index.js';

export default function App() {
    const ctrl = useHotelController();
    const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

    const isAdminView =
        ctrl.viewMode === 'admin' &&
        Boolean(ctrl.currentUser?.hasAdminAccess || ctrl.currentUser?.role === 'staff');

    React.useEffect(() => {
        if (!isAdminView) {
            setIsSidebarOpen(false);
        }
    }, [isAdminView]);

    const pendingBookingsCount = ctrl.bookings.filter(
        b => b.status === 'Chờ check-in' || b.status === 'Đang giữ chỗ'
    ).length;
    const pendingTransactionsCount =
        ctrl.financialSummary?.pendingTransactionCount ??
        ctrl.transactions.filter(t => t.status === 'Chờ xác nhận').length;

    const landingRoomSource =
        Array.isArray(ctrl.availabilityRooms) && ctrl.availabilityRooms.length > 0
            ? ctrl.availabilityRooms
            : ctrl.rooms;

    const selectedDetailRoom = ctrl.selectedRoomId
        ? landingRoomSource.find(r => String(r.id) === String(ctrl.selectedRoomId)) ||
          ctrl.rooms.find(r => String(r.id) === String(ctrl.selectedRoomId)) ||
          null
        : null;

    const handleSwitchActiveStaff = id => {
        if (!ctrl.isSysAdminUser) return;
        ctrl.setActiveStaffId(id);
        const targetStaff = ctrl.staffUsers.find(s => s.id === id);
        ctrl.addToast(
            'Chuyển vai trò thành công',
            `Đang thao tác với tư cách: ${targetStaff?.name || id}`,
            'info'
        );
    };

    const isOnSubpage = Boolean(ctrl.selectedRoomId || ctrl.selectedPolicySlug);
    const handleNavigateFromSubpage = ctrl.selectedPolicySlug
        ? href => ctrl.handleClosePolicy(href)
        : ctrl.selectedRoomId
          ? href => ctrl.handleCloseRoomDetail(href)
          : undefined;

    return (
        <div className="grand-hotel-react-app min-h-[100dvh] bg-canvas text-on-surface">
            <ToastView toasts={ctrl.toasts} />

            {!isAdminView ? (
                <div id="landing-view" className="min-h-[100dvh] flex flex-col bg-canvas text-on-surface">
                    <NavbarView
                        currentUser={ctrl.currentUser}
                        onOpenAuthModal={() => ctrl.openModal('auth')}
                        onOpenCustomerProfile={() => ctrl.openModal('customerProfile')}
                        onOpenMyBookings={() => ctrl.openModal('myBookings')}
                        onEnterAdmin={() => ctrl.handleSetViewMode('admin')}
                        onLogout={ctrl.handleLogout}
                        isSubpage={isOnSubpage}
                        onNavigateSection={handleNavigateFromSubpage}
                    />

                    <main className="flex-1">
                        {ctrl.selectedPolicySlug ? (
                            <PolicyDetailView
                                policySlug={ctrl.selectedPolicySlug}
                                currentUser={ctrl.currentUser}
                                onBack={ctrl.handleClosePolicy}
                                onSelectPolicy={ctrl.handleSelectPolicy}
                                onOpenAuthModal={() => ctrl.openModal('auth')}
                                onOpenCustomerProfile={() => ctrl.openModal('customerProfile')}
                                onNotify={ctrl.addToast}
                            />
                        ) : ctrl.selectedRoomId ? (
                            <RoomDetailView
                                room={selectedDetailRoom}
                                roomId={ctrl.selectedRoomId}
                                otherRooms={landingRoomSource}
                                searchParams={ctrl.searchParams}
                                isLoading={ctrl.isSyncing && ctrl.rooms.length === 0}
                                onBack={ctrl.handleCloseRoomDetail}
                                onSelectOtherRoom={ctrl.handleSelectRoomDetail}
                                onStartBooking={ctrl.handleStartBookingFromDetail}
                            />
                        ) : (
                            <>
                                <HeroView
                                    searchParams={ctrl.searchParams}
                                    setSearchParams={ctrl.setSearchParams}
                                    onSearch={ctrl.handleSearch}
                                />

                                <LandingRoomsView
                                    rooms={ctrl.rooms}
                                    availabilityRooms={ctrl.availabilityRooms}
                                    hasAvailabilityData={ctrl.hasAvailabilityData}
                                    searchParams={ctrl.searchParams}
                                    isLoadingAvailability={ctrl.isLoadingAvailability}
                                    onApplySuggestedDates={ctrl.handleApplySuggestedDates}
                                    currentFilter={ctrl.currentFilter}
                                    onFilterChange={ctrl.setCurrentFilter}
                                    onBookRoom={ctrl.handleBookRoomClick}
                                    onViewRoomDetail={ctrl.handleSelectRoomDetail}
                                    isLoading={ctrl.isSyncing && ctrl.rooms.length === 0}
                                />

                                <AmenitiesBentoView />
                            </>
                        )}
                    </main>

                    <FooterView
                        activePolicySlug={ctrl.selectedPolicySlug}
                        onOpenPolicy={ctrl.handleSelectPolicy}
                        onNavigateSection={handleNavigateFromSubpage}
                    />
                </div>
            ) : (
                <div id="admin-view" className="min-h-[100dvh] bg-canvas text-on-surface flex">
                    <AdminSidebarView
                        adminTab={ctrl.adminTab}
                        isSidebarOpen={isSidebarOpen}
                        onCloseSidebar={() => setIsSidebarOpen(false)}
                        onTabChange={ctrl.handleTabChange}
                        onViewCustomerLanding={() => ctrl.setViewMode('landing')}
                        checkPermission={ctrl.checkPermission}
                        isSysAdminUser={ctrl.isSysAdminUser}
                        onLogout={ctrl.handleLogout}
                        pendingBookingsCount={pendingBookingsCount}
                        pendingTransactionsCount={pendingTransactionsCount}
                        staffUsers={ctrl.staffUsers}
                        rolesConfig={ctrl.rolesConfig}
                        activeStaffId={ctrl.activeStaffId}
                        currentUser={ctrl.currentUser}
                        onSwitchActiveStaff={handleSwitchActiveStaff}
                    />

                    <div className="flex-1 min-w-0 flex flex-col min-h-[100dvh]">
                        <AdminTopbarView
                            title={ADMIN_TAB_TITLES[ctrl.adminTab] || 'Quản Trị'}
                            staffUsers={ctrl.staffUsers}
                            rolesConfig={ctrl.rolesConfig}
                            activeStaffId={ctrl.activeStaffId}
                            currentUser={ctrl.currentUser}
                            isSysAdminUser={ctrl.isSysAdminUser}
                            onNavigateTab={ctrl.handleTabChange}
                            lastSyncedAt={ctrl.lastSyncedAt}
                            notifications={ctrl.notifications}
                            unreadNotificationsCount={ctrl.unreadNotificationsCount}
                            isRealtimeConnected={ctrl.isRealtimeConnected}
                            bellShakeTick={ctrl.bellShakeTick}
                            onNotificationClick={ctrl.handleNotificationClick}
                            onMarkAllNotificationsRead={ctrl.handleMarkAllNotificationsRead}
                            onSwitchActiveStaff={handleSwitchActiveStaff}
                            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
                        />

                        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
                            {ctrl.adminTab === 'dashboard' && (
                                <DashboardView
                                    rooms={ctrl.rooms}
                                    bookings={ctrl.bookings}
                                    transactions={ctrl.transactions}
                                    financialSummary={ctrl.financialSummary}
                                    financialSummaryError={ctrl.financialSummaryError}
                                    fetchFinancialSummary={ctrl.fetchFinancialSummary}
                                    historicalRevenue={ctrl.historicalRevenue}
                                    checkPermission={ctrl.checkPermission}
                                    onNavigateTab={ctrl.handleTabChange}
                                    addToast={ctrl.addToast}
                                />
                            )}

                            {ctrl.adminTab === 'rooms-management' && (
                                <RoomsView
                                    rooms={ctrl.rooms}
                                    bookings={ctrl.bookings}
                                    timelineError={ctrl.roomsError || ctrl.bookingsError}
                                    onRetryTimeline={ctrl.retryRoomsAndBookings}
                                    checkPermission={ctrl.checkPermission}
                                    onOpenNewRoomModal={() => ctrl.openModal('newRoom')}
                                    onOpenEditRoomModal={room => ctrl.openModal('newRoom', { room })}
                                    onUpdateRoom={ctrl.handleUpdateRoom}
                                    onDeleteRoom={ctrl.handleDeleteRoom}
                                    onQuickCheckIn={ctrl.handleQuickCheckIn}
                                    onConfirmCheckIn={ctrl.handleConfirmCheckIn}
                                    onOpenCheckoutModal={ctrl.handleOpenCheckoutModal}
                                    onCompleteCleaning={ctrl.handleCompleteCleaning}
                                    onCancelBooking={ctrl.handleCancelBooking}
                                />
                            )}

                            {ctrl.adminTab === 'bookings-management' && (
                                <BookingsView
                                    bookings={ctrl.bookings}
                                    error={ctrl.bookingsError}
                                    onRetry={ctrl.retryBookings}
                                    financialSummary={ctrl.financialSummary}
                                    checkPermission={ctrl.checkPermission}
                                    onQuickWalkInBooking={() => ctrl.handleQuickCheckIn()}
                                    onOpenCccdView={b => ctrl.openModal('adminCccdView', b)}
                                    onConfirmCheckIn={ctrl.handleConfirmCheckIn}
                                    onOpenCheckoutModal={ctrl.handleOpenCheckoutModal}
                                    onOpenChangeRoomModal={ctrl.handleOpenChangeRoomModal}
                                    onCancelBooking={ctrl.handleCancelBooking}
                                />
                            )}

                            {ctrl.adminTab === 'saga-monitor' && (
                                <SagaMonitorView
                                    sagas={ctrl.sagas}
                                    rooms={ctrl.rooms}
                                    isLoading={ctrl.isLoadingSagas}
                                    isSysAdminUser={ctrl.isSysAdminUser}
                                    onRefresh={ctrl.fetchSagas}
                                    onSimulateRollback={ctrl.handleSimulateSagaRollback}
                                />
                            )}

                            {ctrl.adminTab === 'financial-ledger' && (
                                <LedgerView
                                    transactions={ctrl.transactions}
                                    bookings={ctrl.bookings}
                                    financialSummary={ctrl.financialSummary}
                                    financialSummaryError={ctrl.financialSummaryError}
                                    transactionsPage={ctrl.transactionsPage}
                                    isLoadingTransactionsPage={ctrl.isLoadingTransactionsPage}
                                    fetchTransactionsPaged={ctrl.fetchTransactionsPaged}
                                    fetchFinancialSummary={ctrl.fetchFinancialSummary}
                                    checkPermission={ctrl.checkPermission}
                                    onOpenManualTxModal={() => ctrl.openModal('manualTx')}
                                    onConfirmTransaction={ctrl.handleConfirmTransaction}
                                />
                            )}

                            {ctrl.adminTab === 'users-management' && (
                                <StaffView
                                    staffUsers={ctrl.staffUsers}
                                    rolesConfig={ctrl.rolesConfig}
                                    error={ctrl.staffError}
                                    onRetry={ctrl.retryStaff}
                                    checkPermission={ctrl.checkPermission}
                                    onOpenAddStaffModal={() => ctrl.openModal('staff')}
                                    onOpenEditStaffModal={s => ctrl.openModal('staff', { staff: s })}
                                    onToggleStaffStatus={ctrl.handleToggleStaffStatus}
                                    onDeleteStaffUser={ctrl.handleDeleteStaffUser}
                                />
                            )}

                            {ctrl.adminTab === 'permissions-config' && (
                                <PermissionsView
                                    rolesConfig={ctrl.rolesConfig}
                                    permissionGroups={PERMISSION_GROUPS}
                                    error={ctrl.rolesError}
                                    onRetry={ctrl.retryRoles}
                                    onPermissionToggle={ctrl.handlePermissionToggle}
                                    onOpenNewRoleModal={() => ctrl.openModal('newRole')}
                                    onResetRolesMatrix={ctrl.handleResetRolesMatrix}
                                    onSavePermissions={ctrl.handleSavePermissions}
                                    onDeleteRole={ctrl.handleDeleteRole}
                                    isSavingPermissions={ctrl.isSavingPermissions}
                                    dirtyRolesCount={ctrl.dirtyRolesCount}
                                />
                            )}

                            {ctrl.adminTab === 'audit-logs' && ctrl.isSysAdminUser && (
                                <AuditLogsView
                                    auditLogs={ctrl.auditLogs}
                                    rolesConfig={ctrl.rolesConfig}
                                    error={ctrl.auditLogsError}
                                    isLoading={ctrl.isLoadingAuditLogs}
                                    onRefresh={() => ctrl.fetchAuditLogs()}
                                />
                            )}
                        </main>
                    </div>
                </div>
            )}

            <ModalsView
                activeModal={ctrl.activeModal}
                modalData={ctrl.modalData}
                onCloseModal={ctrl.closeModal}
                currentUser={ctrl.currentUser}
                onLoginSuccess={ctrl.handleLoginSuccess}
                onRegisterSuccess={ctrl.handleRegisterSuccess}
                onRefreshProfile={ctrl.refreshCurrentUserProfile}
                onUpdateProfileSuccess={ctrl.handleUpdateProfileSuccess}
                onSubmitBooking={ctrl.handleSubmitBooking}
                onRegisterWaitlist={ctrl.handleRegisterWaitlist}
                onConfirmQrPaid={ctrl.handleConfirmQrPaid}
                onCancelHold={ctrl.handleCancelHeldBooking}
                onCancelCustomerBooking={ctrl.handleCustomerCancelBooking}
                onResumeQrPayment={ctrl.handleResumeHeldBookingQr}
                onFinalizeCheckout={ctrl.handleFinalizeCheckout}
                onConfirmChangeRoom={ctrl.handleConfirmChangeRoom}
                onCreateManualTx={ctrl.handleCreateManualTx}
                onCreateRoom={ctrl.handleCreateRoom}
                onUpdateRoom={ctrl.handleUpdateRoom}
                onSaveStaff={ctrl.handleSaveStaff}
                onCreateRole={ctrl.handleCreateRole}
                bookings={ctrl.bookings}
                bookingsError={ctrl.bookingsError}
                onRetryBookings={ctrl.retryBookings}
                transactions={ctrl.transactions}
                rooms={ctrl.rooms}
                availabilityRooms={ctrl.availabilityRooms}
                searchParams={ctrl.searchParams}
                rolesConfig={ctrl.rolesConfig}
                initialCheckIn={ctrl.searchParams.checkIn}
                initialCheckOut={ctrl.searchParams.checkOut}
                initialGuests={ctrl.searchParams.guests}
                onBookRoom={ctrl.handleBookRoomClick}
                onApplySuggestedDates={ctrl.handleApplySuggestedDates}
            />

            <ConfirmDialog
                isOpen={Boolean(ctrl.confirmDialog)}
                onClose={ctrl.closeConfirmDialog}
                onConfirm={ctrl.handleConfirmDialogConfirm}
                title={ctrl.confirmDialog?.title}
                description={ctrl.confirmDialog?.description}
                confirmLabel={ctrl.confirmDialog?.confirmLabel}
                cancelLabel={ctrl.confirmDialog?.cancelLabel}
                tone={ctrl.confirmDialog?.tone}
                isLoading={ctrl.isConfirmLoading}
            />
        </div>
    );
}
