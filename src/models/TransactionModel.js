/**
 * ============================================================================
 * MODEL: TransactionModel
 * ============================================================================
 * Định nghĩa thực thể giao dịch thu chi, ngân hàng MB Bank và định dạng tiền tệ
 */

export const HOTEL_BANK_CONFIG = {
    bankId: 'MB',
    accountNo: '098888899',
    accountName: 'GRAND HOTEL AND RESORTS',
    template: 'compact2'
};

// Zero-Mock: Dữ liệu khởi tạo rỗng, 100% nạp từ MongoDB Atlas
export const INITIAL_TRANSACTIONS = [];

export function formatVND(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
}

export function isConfirmedTransaction(tx) {
    return Boolean(tx && tx.status !== 'Chờ xác nhận' && tx.status !== 'Đã hủy');
}

export function formatVietQRContent(content) {
    return String(content || '')
        .replace(/[^a-zA-Z0-9 ]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

export function generateVietQRUrl(amount, content) {
    const cleanContent = encodeURIComponent(formatVietQRContent(content));
    return `https://img.vietqr.io/image/${HOTEL_BANK_CONFIG.bankId}-${HOTEL_BANK_CONFIG.accountNo}-${HOTEL_BANK_CONFIG.template}.png?amount=${amount}&addInfo=${cleanContent}&accountName=${encodeURIComponent(HOTEL_BANK_CONFIG.accountName)}`;
}
