/**
 * ============================================================================
 * MODEL: PolicyModel
 * ============================================================================
 * Dữ liệu chuẩn cho 3 trang Quy định & Pháp lý (Quy định lưu trú CCCD,
 * Cổng thanh toán VietQR NAPAS, Chính sách bảo mật).
 * Chỉ chứa dữ liệu thuần và hàm tra cứu — không import React hay icon UI.
 */

import { HOTEL_BANK_CONFIG } from './TransactionModel.js';

export const LEGAL_POLICIES = {
    'cccd-policy': {
        slug: 'cccd-policy',
        iconKey: 'cccd',
        title: 'Quy định lưu trú CCCD',
        docCode: 'GH-CCCD-01',
        effectiveLabel: 'Hiệu lực 2026',
        updatedAt: '01/2026',
        summary:
            'Hướng dẫn đầy đủ về nghĩa vụ định danh công dân, tải ảnh CCCD gắn chip 2 mặt trực tuyến trước khi đến và quy trình xác thực giấy tờ lưu trú tại Grand Hotel & Resorts.',
        highlights: [
            { label: 'Giấy tờ hợp lệ', value: 'CCCD gắn chip / Hộ chiếu' },
            { label: 'Nhận & trả phòng', value: '14:00 nhận · 12:00 trả' },
            { label: 'Ảnh CCCD trực tuyến', value: '2 mặt · JPG/PNG/WEBP ≤ 2MB' },
        ],
        sections: [
            {
                id: 'yeu-cau-dinh-danh',
                number: '01',
                title: 'Yêu cầu giấy tờ định danh bắt buộc',
                description:
                    'Theo quy định pháp luật hiện hành về đăng ký tạm trú và quản lý lưu trú du lịch, toàn bộ khách lưu trú tại Grand Hotel & Resorts cần cung cấp giấy tờ định danh hợp lệ còn thời hạn.',
                bullets: [
                    'Công dân Việt Nam từ đủ 14 tuổi trở lên: xuất trình Căn cước công dân (CCCD) gắn chip, thẻ Căn cước hoặc tài khoản định danh điện tử VNeID mức độ 2.',
                    'Khách quốc tế: xuất trình Hộ chiếu gốc còn hiệu lực kèm thị thực/dấu nhập cảnh hợp lệ (hoặc giấy miễn thị thực theo quy định).',
                    'Trẻ em dưới 14 tuổi đi cùng người giám hộ: xuất trình giấy khai sinh hoặc hộ chiếu và phải đi kèm người lớn đủ thẩm quyền chịu trách nhiệm lưu trú.',
                ],
            },
            {
                id: 'quy-trinh-truc-tuyen',
                number: '02',
                title: 'Quy trình định danh CCCD 2 mặt trực tuyến',
                description:
                    'Quý khách có thể chủ động hoàn tất hồ sơ định danh ngay trên hệ thống trực tuyến để rút ngắn thời gian làm thủ tục và nhận chìa khóa ngay tại sảnh.',
                bullets: [
                    'Đăng nhập tài khoản khách hàng, mở mục Hồ sơ CCCD và tải lên ảnh rõ nét cả mặt trước lẫn mặt sau của CCCD.',
                    'Định dạng ảnh hỗ trợ: JPG, PNG hoặc WEBP với dung lượng tối đa 2MB mỗi ảnh; tránh lóa sáng, mờ chữ hoặc che khuất góc thẻ.',
                    'Nhập chính xác họ tên, số CCCD, ngày cấp và nơi cấp khớp với thông tin trên giấy tờ gốc để bộ phận lễ tân đối chiếu nhanh khi check-in.',
                ],
            },
            {
                id: 'nhan-tra-phong',
                number: '03',
                title: 'Quy định giờ nhận/trả phòng & khách đi cùng',
                description:
                    'Việc khai báo đầy đủ số lượng và danh tính từng khách lưu trú giúp đảm bảo an ninh, bảo hiểm nội bộ và quyền lợi tiện ích theo từng hạng phòng.',
                bullets: [
                    'Giờ nhận phòng tiêu chuẩn từ 14:00 và giờ trả phòng trước 12:00 trưa hôm sau.',
                    'Khách nhận phòng sớm hoặc trả phòng muộn được hỗ trợ tùy theo tình trạng phòng trống thực tế và có thể áp dụng phụ thu theo biểu phí hiện hành.',
                    'Tất cả người lớn lưu trú cùng phòng (kể cả khách phát sinh thêm) đều cần đăng ký thông tin CCCD/Hộ chiếu tại quầy lễ tân trước khi vào khu vực phòng nghỉ.',
                ],
            },
            {
                id: 'ho-tro-tai-quay',
                number: '04',
                title: 'Hỗ trợ tại quầy lễ tân 24/7 & trường hợp ngoại lệ',
                description:
                    'Bộ phận lễ tân Grand Hotel trực 24/7 nhằm hỗ trợ kịp thời cho khách đặt trực tiếp (walk-in) hoặc chưa kịp tải ảnh CCCD trước giờ đến.',
                bullets: [
                    'Khách đặt phòng trực tiếp tại quầy (walk-in) có thể xuất trình bản gốc CCCD hoặc VNeID mức độ 2 để nhân viên hỗ trợ khai báo ngay tại chỗ.',
                    'Trong trường hợp giấy tờ bị thất lạc hoặc đang chờ cấp lại, quý khách vui lòng xuất trình giấy xác nhận hợp lệ từ cơ quan có thẩm quyền để được tư vấn phương án lưu trú.',
                    'Khách sạn có quyền từ chối bàn giao phòng nếu thông tin người nhận phòng không khớp với giấy tờ hợp lệ hoặc không hoàn tất nghĩa vụ khai báo cư trú.',
                ],
            },
        ],
        faqs: [
            {
                question: 'Tôi đã tải ảnh CCCD trực tuyến thì khi đến khách sạn có cần mang bản gốc không?',
                answer:
                    'Quý khách vẫn nên mang theo bản gốc CCCD/Hộ chiếu hoặc mở sẵn tài khoản VNeID mức độ 2 để lễ tân đối chiếu nhanh khi cần xác thực trực tiếp hoặc phục vụ kiểm tra hành chính.',
            },
            {
                question: 'Tôi đi cùng người thân hoặc bạn bè thì có cần khai báo cho tất cả mọi người không?',
                answer:
                    'Có. Theo quy định cư trú, mọi khách lưu trú qua đêm tại phòng đều phải khai báo định danh đầy đủ với bộ phận lễ tân trước khi nhận chìa khóa.',
            },
            {
                question: 'Tôi có thể thay đổi hoặc xóa ảnh CCCD sau khi đã hoàn tất kỳ nghỉ không?',
                answer:
                    'Quý khách có thể cập nhật trực tiếp trong mục Hồ sơ CCCD trên website hoặc liên hệ bộ phận hỗ trợ qua hotline (+84) 1900 8888 99 để yêu cầu xóa dữ liệu theo chính sách bảo mật.',
            },
        ],
    },
    'vietqr-napas': {
        slug: 'vietqr-napas',
        iconKey: 'vietqr',
        title: 'Cổng thanh toán VietQR NAPAS',
        docCode: 'GH-PAY-02',
        effectiveLabel: 'Hiệu lực 2026',
        updatedAt: '01/2026',
        summary:
            'Quy trình thanh toán chuyển khoản VietQR NAPAS 24/7 tới tài khoản MB Bank chính thức của Grand Hotel & Resorts với 0% phụ phí thẻ và đối soát trực tiếp từ bộ phận tài chính.',
        highlights: [
            { label: 'Ngân hàng thụ hưởng', value: `MB Bank (${HOTEL_BANK_CONFIG.bankId})` },
            { label: 'Số tài khoản', value: HOTEL_BANK_CONFIG.accountNo },
            { label: 'Phụ phí & Vận hành', value: '0% phụ phí · 24/7' },
        ],
        bankTransferInfo: {
            bankName: 'MB Bank (Ngân hàng TMCP Quân Đội)',
            bankId: HOTEL_BANK_CONFIG.bankId,
            accountNo: HOTEL_BANK_CONFIG.accountNo,
            accountName: HOTEL_BANK_CONFIG.accountName,
            syntaxExample: 'DAT COC <MÃ ĐƠN>',
        },
        sections: [
            {
                id: 'tai-khoan-thu-huong',
                number: '01',
                title: 'Thông tin tài khoản thụ hưởng chính thức',
                description:
                    'Grand Hotel & Resorts chỉ sử dụng duy nhất tài khoản doanh nghiệp dưới đây để tiếp nhận tiền đặt cọc và thanh toán phòng qua chuẩn VietQR NAPAS 24/7.',
                bullets: [
                    `Ngân hàng: MB Bank (Ngân hàng TMCP Quân Đội) — Mã định danh: ${HOTEL_BANK_CONFIG.bankId}.`,
                    `Số tài khoản: ${HOTEL_BANK_CONFIG.accountNo} — Chủ tài khoản: ${HOTEL_BANK_CONFIG.accountName}.`,
                    'Quý khách vui lòng kiểm tra đúng tên chủ tài khoản hiển thị trên ứng dụng ngân hàng trước khi xác nhận chuyển khoản; khách sạn không nhận tiền qua tài khoản cá nhân.',
                ],
            },
            {
                id: 'dat-coc-giu-cho',
                number: '02',
                title: 'Quy trình đặt cọc & thời gian giữ chỗ ngắn hạn',
                description:
                    'Khi tạo yêu cầu đặt phòng trực tuyến, hệ thống sẽ sinh mã VietQR động tích hợp sẵn số tiền và nội dung chuyển khoản tương ứng với mã đơn hàng.',
                bullets: [
                    'Hỗ trợ linh hoạt hai phương án thanh toán trực tuyến: đặt cọc 50% giá trị đơn hoặc thanh toán 100% toàn bộ kỳ nghỉ, hoàn toàn 0% phụ phí thẻ.',
                    'Mỗi đơn đặt phòng mới được giữ chỗ tạm thời theo đồng hồ đếm ngược hiển thị trên cửa sổ thanh toán VietQR để tránh trùng lịch giữa nhiều khách cùng lúc.',
                    'Khuyến nghị quét trực tiếp mã QR động bằng ứng dụng ngân hàng hỗ trợ VietQR/NAPAS 24/7 để tự động điền chính xác số tiền và cú pháp DAT COC <MÃ ĐƠN>.',
                ],
            },
            {
                id: 'doi-soat-xac-nhan',
                number: '03',
                title: 'Đối soát trực tiếp & xác nhận trạng thái đơn',
                description:
                    'Mọi giao dịch chuyển khoản VietQR đều được ghi nhận vào sổ quỹ tài chính và đối soát minh bạch trước khi chuyển trạng thái xác nhận lưu trú.',
                bullets: [
                    'Sau khi hoàn tất chuyển khoản trên ứng dụng ngân hàng, quý khách nhấn nút xác nhận đã chuyển khoản trên màn hình VietQR để gửi yêu cầu đối soát.',
                    'Bộ phận tài chính kiểm tra sao kê thực tế và cập nhật trạng thái giao dịch trực tiếp trên hệ thống; thông tin đơn hiển thị rõ trong mục Đơn của tôi.',
                    'Hóa đơn và biên nhận điện tử được lưu gắn liền với mã đơn đặt phòng và sẵn sàng xuất khi khách làm thủ tục trả phòng (check-out).',
                ],
            },
            {
                id: 'xu-ly-su-co',
                number: '04',
                title: 'Xử lý chuyển nhầm nội dung, hết hạn giữ chỗ & hoàn hủy',
                description:
                    'Trong trường hợp gặp gián đoạn mạng ngân hàng hoặc sai sót khi nhập nội dung chuyển khoản, đội ngũ tài chính sẽ hỗ trợ rà soát thủ công.',
                bullets: [
                    'Nếu quên ghi hoặc ghi sai nội dung DAT COC <MÃ ĐƠN>, quý khách vui lòng giữ ảnh biên lai giao dịch và liên hệ hotline (+84) 1900 8888 99 hoặc email concierge@grandhotel.vn.',
                    'Nếu đơn giữ chỗ đã hết thời gian đếm ngược nhưng tài khoản đã bị trừ tiền, giao dịch sẽ được ưu tiên đối soát lại để khôi phục phòng trống tương đương hoặc hoàn tiền theo quy định.',
                    'Yêu cầu hoàn tiền do hủy/đổi lịch hợp lệ sẽ được chuyển trả về đúng tài khoản nguồn đã thanh toán sau khi bộ phận tài chính xác nhận chứng từ.',
                ],
            },
        ],
        faqs: [
            {
                question: 'Chuyển khoản qua VietQR NAPAS có bị tính thêm phụ phí giao dịch không?',
                answer:
                    'Không. Grand Hotel & Resorts áp dụng mức 0% phụ phí thanh toán đối với toàn bộ giao dịch chuyển khoản VietQR NAPAS 24/7 tới tài khoản MB Bank chính thức.',
            },
            {
                question: 'Tôi thanh toán vào ban đêm hoặc cuối tuần thì có được xác nhận không?',
                answer:
                    'Cổng VietQR NAPAS hoạt động liên tục 24/7 kể cả ngày lễ và cuối tuần. Hệ thống ghi nhận yêu cầu ngay lập tức và bộ phận lễ tân/tài chính trực ca sẽ đối soát xác nhận đơn.',
            },
            {
                question: 'Phải làm gì nếu tôi đóng nhầm cửa sổ mã QR trước khi hoàn tất chuyển khoản?',
                answer:
                    'Nếu đơn vẫn còn trong thời gian giữ chỗ, quý khách có thể mở mục Đơn của tôi trên thanh điều hướng để mở lại đúng mã QR thanh toán của đơn đó.',
            },
        ],
    },
    'privacy-policy': {
        slug: 'privacy-policy',
        iconKey: 'privacy',
        title: 'Chính sách bảo mật',
        docCode: 'GH-PRV-03',
        effectiveLabel: 'Hiệu lực 2026',
        updatedAt: '01/2026',
        summary:
            'Cam kết bảo vệ thông tin cá nhân, lưu trữ mã hóa nội bộ đối với ảnh CCCD và chỉ sử dụng dữ liệu cho nghiệp vụ lưu trú khách sạn tại Grand Hotel & Resorts.',
        highlights: [
            { label: 'Phạm vi sử dụng', value: 'Nội bộ nghiệp vụ lưu trú' },
            { label: 'Kiểm soát truy cập', value: 'Phân quyền RBAC & Audit Logs' },
            { label: 'Quyền khách hàng', value: 'Xem, cập nhật & yêu cầu xóa' },
        ],
        sections: [
            {
                id: 'du-lieu-thu-thap',
                number: '01',
                title: 'Phạm vi dữ liệu cá nhân & định danh thu thập',
                description:
                    'Hệ thống chỉ thu thập những nhóm thông tin tối thiểu cần thiết để phục vụ việc đặt phòng, khai báo tạm trú và đối soát thanh toán hợp lệ.',
                bullets: [
                    'Thông tin liên hệ cơ bản: họ tên, số điện thoại, địa chỉ email, ngày sinh, giới tính, quốc tịch và địa chỉ cư trú.',
                    'Dữ liệu định danh lưu trú: số CCCD/Hộ chiếu, ngày cấp, nơi cấp và ảnh 2 mặt CCCD do khách chủ động tải lên trong hồ sơ cá nhân.',
                    'Dữ liệu giao dịch đặt phòng: lịch nhận/trả phòng, hạng phòng, dịch vụ đi kèm, mã giao dịch đối soát VietQR (không lưu trữ mật khẩu hay mã PIN ngân hàng).',
                ],
            },
            {
                id: 'muc-dich-su-dung',
                number: '02',
                title: 'Mục đích sử dụng & cam kết không chia sẻ thương mại',
                description:
                    'Mọi thông tin do khách hàng cung cấp chỉ phục vụ trực tiếp cho trải nghiệm nghỉ dưỡng và nghĩa vụ pháp lý về lưu trú tại khách sạn.',
                bullets: [
                    'Thực hiện đặt phòng, xác thực danh tính khi check-in/check-out, cung cấp dịch vụ bổ sung và xuất chứng từ thanh toán.',
                    'Thực hiện nghĩa vụ khai báo cư trú với cơ quan quản lý nhà nước có thẩm quyền theo đúng quy định pháp luật Việt Nam.',
                    'Tuyệt đối không mua bán, trao đổi hoặc chia sẻ dữ liệu cá nhân và ảnh CCCD của khách hàng cho bên thứ ba vì mục đích quảng cáo hay thương mại.',
                ],
            },
            {
                id: 'luu-tru-bao-mat',
                number: '03',
                title: 'Lưu trữ mã hóa, phân quyền RBAC & nhật ký kiểm toán',
                description:
                    'Hệ thống áp dụng các lớp kiểm soát kỹ thuật và vận hành nghiêm ngặt nhằm ngăn ngừa truy cập trái phép hoặc rò rỉ thông tin định danh.',
                bullets: [
                    'Thông tin cá nhân và ảnh CCCD được mã hóa và lưu trữ nội bộ trong hệ thống bảo mật của khách sạn.',
                    'Áp dụng cơ chế phân quyền theo vai trò (RBAC): chỉ nhân sự lễ tân hoặc quản trị viên được cấp quyền nghiệp vụ mới được phép tra cứu thông tin khách phục vụ check-in.',
                    'Mọi thao tác xem và xử lý nhạy cảm trên hệ thống quản trị đều được ghi vết trong Nhật ký hoạt động (Audit Logs) dành cho quản trị viên hệ thống (SysAdmin) rà soát.',
                ],
            },
            {
                id: 'quyen-khach-hang',
                number: '04',
                title: 'Quyền tra cứu, chỉnh sửa & yêu cầu xóa dữ liệu',
                description:
                    'Khách hàng toàn quyền chủ động kiểm soát hồ sơ cá nhân của mình trong suốt quá trình sử dụng dịch vụ tại Grand Hotel & Resorts.',
                bullets: [
                    'Quyền truy cập & chỉnh sửa: xem lại và cập nhật thông tin cá nhân, thay đổi hoặc gỡ bỏ ảnh CCCD ngay trong mục Hồ sơ CCCD.',
                    'Quyền yêu cầu xóa dữ liệu: liên hệ bộ phận hỗ trợ qua email concierge@grandhotel.vn hoặc hotline (+84) 1900 8888 99 để yêu cầu xóa dữ liệu sau khi hoàn tất nghĩa vụ lưu trữ bắt buộc.',
                    'Mọi yêu cầu liên quan đến bảo mật hoặc nghi ngờ truy cập trái phép sẽ được bộ phận phụ trách tiếp nhận và phản hồi ưu tiên trong vòng 24 giờ.',
                ],
            },
        ],
        faqs: [
            {
                question: 'Nhân viên khách sạn nào được phép xem ảnh CCCD của tôi?',
                answer:
                    'Chỉ những nhân sự được phân quyền rõ ràng trong hệ thống RBAC phục vụ trực tiếp việc xác thực nhận phòng (lễ tân, quản lý ca trực, quản trị hệ thống) mới có quyền truy cập, và mọi thao tác đều được ghi vào nhật ký kiểm toán.',
            },
            {
                question: 'Khách sạn có lưu trữ thông tin thẻ hoặc mật khẩu ứng dụng ngân hàng không?',
                answer:
                    'Không. Mọi giao dịch VietQR NAPAS đều được thực hiện trực tiếp trên ứng dụng ngân hàng của quý khách; hệ thống chỉ lưu mã đơn, số tiền và trạng thái đối soát.',
            },
            {
                question: 'Tôi cần liên hệ ai khi muốn yêu cầu xóa hoặc khiếu nại về dữ liệu cá nhân?',
                answer:
                    'Quý khách có thể gửi email tới concierge@grandhotel.vn hoặc gọi hotline (+84) 1900 8888 99 (kèm mã đơn hoặc số điện thoại đăng ký) để được xác minh và xử lý.',
            },
        ],
    },
};

export const LEGAL_POLICY_LIST = Object.values(LEGAL_POLICIES);

export function getPolicyBySlug(slug) {
    if (!slug || typeof slug !== 'string') return null;
    const normalized = slug.trim();
    return Object.prototype.hasOwnProperty.call(LEGAL_POLICIES, normalized)
        ? LEGAL_POLICIES[normalized]
        : null;
}
