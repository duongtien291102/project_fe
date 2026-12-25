/**
 * Khối tiện ích và chuẩn mực vận hành
 */

import React from 'react';
import { CarProfile, IdentificationCard, QrCode } from '@phosphor-icons/react';
import { HOTEL_BANK_CONFIG } from '../../models/TransactionModel.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function AmenitiesBentoView() {
    const { tx } = useI18n();
    return (
        <section id="amenities" className="py-[clamp(3rem,7vw,6rem)] border-t border-hairline bg-surface">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                <div className="flex flex-col gap-2.5 mb-8">
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                        {tx('Tiện ích & Chuẩn mực vận hành', 'Amenities & Standards')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-muted max-w-[60ch] text-pretty">
                        {tx(
                            'Kết hợp ẩm thực, chăm sóc sức khỏe cùng quy trình định danh CCCD điện tử và thanh toán không tiền mặt.',
                            'Combining fine dining, wellness, express digital ID verification, and seamless cashless payments.'
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    <article className="md:col-span-7 bg-surface border border-hairline rounded-card overflow-hidden flex flex-col shadow-card">
                        <img
                            src={import.meta.env.BASE_URL + 'images/amenities-dining-spa.jpg'}
                            alt={tx(
                                'Buffet sáng Michelin và Lotus Spa tại Grand Hotel',
                                'Michelin breakfast buffet and Lotus Spa at Grand Hotel'
                            )}
                            loading="eager"
                            decoding="async"
                            className="w-full h-64 sm:h-72 md:h-80 object-cover bg-surface-recessed"
                        />
                        <div className="p-6 flex flex-col gap-1.5 bg-surface border-t border-hairline flex-1 justify-center">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                {tx('Buffet sáng Michelin & Lotus Spa', 'Michelin Breakfast & Lotus Spa')}
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                {tx(
                                    'Thực đơn tuyển chọn theo mùa phục vụ từ 06:30 cùng liệu trình trị liệu đá nóng và tinh dầu bản địa.',
                                    'Curated seasonal menus served from 06:30 paired with hot-stone therapy and native botanical oils.'
                                )}
                            </p>
                        </div>
                    </article>

                    <article className="md:col-span-5 bg-primary-soft border border-primary-border rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6">
                        <div className="w-11 h-11 rounded-control bg-surface border border-primary-border flex items-center justify-center text-primary shrink-0">
                            <IdentificationCard size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-primary-soft text-balance">
                                {tx('Định danh CCCD điện tử', 'Digital ID Check-in')}
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                {tx(
                                    'Tải lên CCCD 2 mặt trực tuyến khi đăng ký để hoàn tất khai báo lưu trú trước khi đến, nhận chìa khóa ngay tại sảnh.',
                                    'Upload your two-sided ID during registration to finish check-in ahead of arrival and collect your key seamlessly.'
                                )}
                            </p>
                        </div>
                    </article>

                    <article className="md:col-span-5 bg-surface border border-hairline rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-card">
                        <div className="w-11 h-11 rounded-control bg-surface-recessed border border-hairline flex items-center justify-center text-on-surface shrink-0">
                            <QrCode size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                {tx('Thanh toán VietQR NAPAS 24/7', 'VietQR NAPAS 24/7 Payments')}
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                {tx('Chuyển khoản trực tiếp qua mã QR động MB Bank (', 'Direct dynamic QR transfer to MB Bank (')}
                                <span className="font-mono text-on-surface tabular-nums">{HOTEL_BANK_CONFIG.accountNo}</span>
                                {tx(
                                    ') với mức cọc 50% hoặc 100%, không phụ phí thẻ.',
                                    ') with flexible 50% or 100% options and 0% card surcharge.'
                                )}
                            </p>
                        </div>
                    </article>

                    <article className="md:col-span-7 bg-surface-recessed border border-hairline rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6">
                        <div className="w-11 h-11 rounded-control bg-surface border border-hairline flex items-center justify-center text-on-surface shrink-0">
                            <CarProfile size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                {tx('Đưa đón sân bay & Check-in 24h', 'Airport Transfers & 24h Front Desk')}
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                {tx(
                                    'Xe riêng đón tại sảnh ga quốc nội và quốc tế kết hợp đồng bộ trạng thái dọn phòng theo thời gian thực với bộ phận lễ tân.',
                                    'Private chauffeur pickup from domestic and international terminals synced in real time with housekeeping and front desk.'
                                )}
                            </p>
                        </div>
                    </article>
                </div>
            </div>
        </section>
    );
}
