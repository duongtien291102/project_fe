/**
 * ============================================================================
 * VIEW: AmenitiesBentoView
 * ============================================================================
 * Khối tiện ích & chuẩn mực vận hành (Bento Grid đúng 4 ô)
 */

import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CarProfile, IdentificationCard, QrCode } from '@phosphor-icons/react';

const SPRING = { type: 'spring', stiffness: 100, damping: 20 };

export default function AmenitiesBentoView() {
    const shouldReduceMotion = useReducedMotion();

    const getRevealProps = (delaySec = 0) => {
        if (shouldReduceMotion) {
            return {};
        }
        return {
            initial: { opacity: 0, y: 18 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.15 },
            transition: { ...SPRING, delay: delaySec },
        };
    };

    return (
        <section id="amenities" className="py-[clamp(3rem,7vw,6rem)] border-t border-hairline bg-surface">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                {/* Vertically Stacked Section Header (No eyebrow, no split header) */}
                <div className="flex flex-col gap-2.5 mb-8">
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                        Tiện ích &amp; Chuẩn mực vận hành
                    </h2>
                    <p className="font-body text-body-md text-on-surface-muted max-w-[60ch] text-pretty">
                        Kết hợp ẩm thực, chăm sóc sức khỏe cùng quy trình định danh CCCD điện tử và thanh toán không tiền mặt.
                    </p>
                </div>

                {/* Exact 4-Cell Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Cell 1: Large Visual Tile (7 cols) */}
                    <motion.article
                        {...getRevealProps(0)}
                        className="md:col-span-7 bg-surface border border-hairline rounded-card overflow-hidden flex flex-col shadow-card"
                    >
                        <img
                            src="/images/amenities-dining-spa.jpg"
                            alt="Buffet sáng Michelin và Lotus Spa tại Grand Hotel"
                            loading="lazy"
                            className="w-full h-64 sm:h-72 md:h-80 object-cover"
                        />
                        <div className="p-6 flex flex-col gap-1.5 bg-surface border-t border-hairline flex-1 justify-center">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                Buffet sáng Michelin &amp; Lotus Spa
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                Thực đơn tuyển chọn theo mùa phục vụ từ 06:30 cùng liệu trình trị liệu đá nóng và tinh dầu bản địa.
                            </p>
                        </div>
                    </motion.article>

                    {/* Cell 2: Emerald Soft Tint Tile (5 cols) */}
                    <motion.article
                        {...getRevealProps(0.05)}
                        className="md:col-span-5 bg-primary-soft border border-primary-border rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6"
                    >
                        <div className="w-11 h-11 rounded-control bg-surface border border-primary-border flex items-center justify-center text-primary shrink-0">
                            <IdentificationCard size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-primary-soft text-balance">
                                Định danh CCCD điện tử
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                Tải lên CCCD 2 mặt trực tuyến khi đăng ký để hoàn tất khai báo lưu trú trước khi đến, nhận chìa khóa ngay tại sảnh.
                            </p>
                        </div>
                    </motion.article>

                    {/* Cell 3: Studio White Hairline Tile (5 cols) */}
                    <motion.article
                        {...getRevealProps(0.08)}
                        className="md:col-span-5 bg-surface border border-hairline rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6 shadow-card"
                    >
                        <div className="w-11 h-11 rounded-control bg-surface-recessed border border-hairline flex items-center justify-center text-on-surface shrink-0">
                            <QrCode size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                Thanh toán VietQR NAPAS 24/7
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                Chuyển khoản trực tiếp qua mã QR động MB Bank (
                                <span className="font-mono text-on-surface tabular-nums">098888899</span>
                                ) với mức cọc 50% hoặc 100%, không phụ phí thẻ.
                            </p>
                        </div>
                    </motion.article>

                    {/* Cell 4: Mineral Mist Tile (7 cols) */}
                    <motion.article
                        {...getRevealProps(0.12)}
                        className="md:col-span-7 bg-surface-recessed border border-hairline rounded-card p-6 lg:p-8 flex flex-col justify-between gap-6"
                    >
                        <div className="w-11 h-11 rounded-control bg-surface border border-hairline flex items-center justify-center text-on-surface shrink-0">
                            <CarProfile size={22} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="flex flex-col gap-2">
                            <h3 className="font-headline text-title-md text-on-surface text-balance">
                                Đưa đón sân bay &amp; Check-in 24h
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                Xe riêng đón tại sảnh ga quốc nội và quốc tế kết hợp đồng bộ trạng thái dọn phòng theo thời gian thực với bộ phận lễ tân.
                            </p>
                        </div>
                    </motion.article>
                </div>
            </div>
        </section>
    );
}
