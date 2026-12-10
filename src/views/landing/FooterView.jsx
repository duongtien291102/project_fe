/**
 * ============================================================================
 * VIEW: FooterView
 * ============================================================================
 * Chân trang 3 cột hiển thị thương hiệu, liên kết nhanh và quy định CCCD / VietQR
 */

import React from 'react';
import { EnvelopeSimple, IdentificationCard, MapPin, Phone, QrCode, ShieldCheck } from '@phosphor-icons/react';

const LEGAL_NOTES = [
    {
        title: 'Quy định lưu trú CCCD',
        detail: 'Khách lưu trú thực hiện định danh CCCD 2 mặt trực tuyến hoặc xuất trình giấy tờ hợp lệ khi nhận phòng theo quy định cư trú hiện hành.',
        Icon: IdentificationCard,
    },
    {
        title: 'Cổng thanh toán VietQR NAPAS',
        detail: 'Hỗ trợ chuyển khoản VietQR 24/7 tới tài khoản MB Bank 098888899 với xác nhận đối soát trực tiếp từ bộ phận tài chính.',
        Icon: QrCode,
    },
    {
        title: 'Chính sách bảo mật',
        detail: 'Thông tin cá nhân và ảnh CCCD được mã hóa lưu trữ nội bộ, chỉ phục vụ nghiệp vụ lưu trú khách sạn.',
        Icon: ShieldCheck,
    },
];

export default function FooterView({ onShowPolicy }) {
    const handlePolicyClick = (title, detail) => {
        if (onShowPolicy) {
            onShowPolicy(title, detail);
            return;
        }
        if (typeof document !== 'undefined') {
            document.getElementById('amenities')?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <footer className="bg-surface border-t border-hairline py-12 lg:py-16 mt-auto">
            <div className="max-w-[1400px] mx-auto px-4 md:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    {/* Column 1: Brand & Contact */}
                    <div className="flex flex-col gap-3">
                        <a
                            href="#home"
                            className="inline-flex flex-col leading-none w-fit rounded-control py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <span className="font-headline text-[15px] font-semibold tracking-[0.08em] text-on-surface">
                                GRAND HOTEL
                            </span>
                            <span className="font-mono text-mono-xs text-on-surface-subtle tracking-[0.14em] mt-1">
                                RESORT &amp; SUITES
                            </span>
                        </a>

                        <div className="flex flex-col gap-2 pt-1">
                            <p className="font-body text-body-sm text-on-surface-muted inline-flex items-start gap-2">
                                <MapPin size={16} weight="regular" className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                <span>01 Đại lộ Hoàng Gia, TP. Biển</span>
                            </p>
                            <a
                                href="tel:+841900888899"
                                className="min-h-[44px] font-mono text-mono-md text-on-surface tabular-nums inline-flex items-center gap-2 hover:text-primary transition-colors duration-150 w-fit"
                            >
                                <Phone size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>(+84) 1900 8888 99</span>
                            </a>
                            <a
                                href="mailto:concierge@grandhotel.vn"
                                className="min-h-[44px] font-mono text-mono-md text-on-surface-muted inline-flex items-center gap-2 hover:text-primary transition-colors duration-150 w-fit"
                            >
                                <EnvelopeSimple size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>concierge@grandhotel.vn</span>
                            </a>
                        </div>
                    </div>

                    {/* Column 2: Quick Links */}
                    <div className="flex flex-col gap-2">
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle mb-1">
                            Liên kết nhanh
                        </h3>
                        <a
                            href="#home"
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            Trang chủ
                        </a>
                        <a
                            href="#rooms"
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            Bộ sưu tập phòng
                        </a>
                        <a
                            href="#amenities"
                            className="min-h-[44px] inline-flex items-center font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 w-fit"
                        >
                            Tiện ích &amp; Chuẩn mực
                        </a>
                    </div>

                    {/* Column 3: Legal & Compliance */}
                    <div className="flex flex-col gap-2">
                        <h3 className="font-mono text-mono-xs uppercase tracking-[0.12em] text-on-surface-subtle mb-1">
                            Quy định &amp; Pháp lý
                        </h3>
                        {LEGAL_NOTES.map(({ title, detail, Icon }) => (
                            <button
                                key={title}
                                type="button"
                                onClick={() => handlePolicyClick(title, detail)}
                                className="min-h-[44px] inline-flex items-center gap-2 text-left font-body text-body-sm text-on-surface-muted hover:text-primary transition-colors duration-150 cursor-pointer w-fit"
                            >
                                <Icon size={16} weight="regular" className="text-primary shrink-0" aria-hidden="true" />
                                <span>{title}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-hairline flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-on-surface-subtle">
                    <p className="font-body text-[13px] leading-[18px]">
                        &copy; 2026 Grand Hotel &amp; Resorts. Bảo lưu mọi quyền.
                    </p>
                    <p className="font-mono text-mono-xs uppercase tracking-[0.08em]">
                        Định danh CCCD · VietQR NAPAS 24/7
                    </p>
                </div>
            </div>
        </footer>
    );
}
