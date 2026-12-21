/**
 * Barrel export giữ nguyên giao diện ApiService.* sau khi tách theo domain.
 */

import { onUnauthorized } from './api/httpClient.js';
import { authApi } from './api/authApi.js';
import { roomsBookingsApi } from './api/roomsBookingsApi.js';
import { bookingLifecycleApi } from './api/bookingLifecycleApi.js';
import { financeAdminApi } from './api/financeAdminApi.js';
import { customersApi } from './api/customersApi.js';
import { subscribeNotifications } from './api/sseClient.js';

export { API_BASE_URL } from './api/httpClient.js';

export const ApiService = {
    onUnauthorized,
    ...authApi,
    ...roomsBookingsApi,
    ...bookingLifecycleApi,
    ...financeAdminApi,
    ...customersApi,
    subscribeNotifications
};
