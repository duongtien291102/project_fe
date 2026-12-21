/**
 * Dữ liệu chuẩn cho 3 trang Quy định & Pháp lý (Quy định lưu trú CCCD,
 * Cổng thanh toán VietQR NAPAS, Chính sách bảo mật).
 * Chỉ chứa dữ liệu thuần và hàm tra cứu — không import React hay icon UI.
 */

import { HOTEL_BANK_CONFIG } from './TransactionModel.js';
import { getLocale, isEnglish } from '../i18n/localeStore.js';

const LEGAL_POLICIES = {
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
            { label: 'Kiểm soát truy cập', value: 'Phân quyền nội bộ & Nhật ký truy cập' },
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
                title: 'Lưu trữ mã hóa, phân quyền chặt chẽ & giám sát truy cập',
                description:
                    'Hệ thống áp dụng các lớp kiểm soát kỹ thuật và vận hành nghiêm ngặt nhằm ngăn ngừa truy cập trái phép hoặc rò rỉ thông tin định danh.',
                bullets: [
                    'Thông tin cá nhân và ảnh CCCD được mã hóa và lưu trữ nội bộ trong hệ thống bảo mật của khách sạn.',
                    'Áp dụng quy trình phân quyền nghiêm ngặt theo từng bộ phận: chỉ nhân sự lễ tân hoặc quản lý được ủy quyền mới được phép tra cứu thông tin khách phục vụ thủ tục nhận phòng.',
                    'Mọi thao tác xem và xử lý thông tin nhạy cảm trên hệ thống quản trị đều được lưu vết trong nhật ký hoạt động nội bộ để bộ phận quản trị kiểm soát an toàn dữ liệu.',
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
                    'Chỉ những nhân sự được phân quyền phục vụ trực tiếp việc xác thực nhận phòng (lễ tân, quản lý ca trực, quản trị viên) mới được phép truy cập, và mọi thao tác đều được lưu vết để đảm bảo an toàn thông tin.',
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

const LEGAL_POLICIES_EN = {
    'cccd-policy': {
        slug: 'cccd-policy',
        iconKey: 'cccd',
        title: 'ID / Passport Stay Policy',
        docCode: 'GH-CCCD-01',
        effectiveLabel: 'Effective 2026',
        updatedAt: '01/2026',
        summary:
            'Complete guidance on guest identity verification, uploading front and back chip-ID photos online prior to arrival, and check-in document verification at Grand Hotel & Resorts.',
        highlights: [
            { label: 'Accepted IDs', value: 'Chip ID (CCCD) / Passport' },
            { label: 'Check-in & Out', value: '14:00 check-in · 12:00 check-out' },
            { label: 'Online ID Photos', value: '2 sides · JPG/PNG/WEBP ≤ 2MB' },
        ],
        sections: [
            {
                id: 'yeu-cau-dinh-danh',
                number: '01',
                title: 'Mandatory Identification Requirements',
                description:
                    'Under applicable temporary residence and hospitality regulations, all guests staying at Grand Hotel & Resorts must present a valid, unexpired identity document.',
                bullets: [
                    'Vietnamese citizens aged 14 and older: present a chip-based Citizen ID (CCCD), ID card, or verified Level 2 VNeID electronic identity.',
                    'International guests: present an original valid Passport with a valid visa/entry stamp (or visa exemption proof as applicable).',
                    'Children under 14 accompanied by a guardian: present a birth certificate or passport and stay with an authorized adult.',
                ],
            },
            {
                id: 'quy-trinh-truc-tuyen',
                number: '02',
                title: 'Online Two-Sided ID Verification Process',
                description:
                    'Guests may complete their ID profile online in advance to shorten lobby check-in time and receive room keys right upon arrival.',
                bullets: [
                    'Sign in to your account, open the ID Profile section, and upload clear front and back images of your Citizen ID.',
                    'Supported formats: JPG, PNG, or WEBP up to 2MB per photo; avoid glare, blur, or cropped corners.',
                    'Ensure your full name, ID number, issue date, and issuing authority match your original document for rapid front-desk verification.',
                ],
            },
            {
                id: 'nhan-tra-phong',
                number: '03',
                title: 'Check-in/Check-out Hours & Accompanying Guests',
                description:
                    'Registering the count and identity of every staying guest ensures property security, insurance compliance, and proper room entitlements.',
                bullets: [
                    'Standard check-in starts at 14:00 and check-out is before 12:00 noon the following day.',
                    'Early check-in or late check-out is available based on real-time room availability and may incur applicable surcharges.',
                    'All accompanying adult guests (including extra guests) must register their ID/Passport at the front desk before entering the rooms.',
                ],
            },
            {
                id: 'ho-tro-tai-quay',
                number: '04',
                title: '24/7 Front Desk Support & Exceptions',
                description:
                    'Our front desk team operates 24/7 to assist walk-in guests or travelers who have not uploaded ID images before arrival.',
                bullets: [
                    'Walk-in guests may present an original CCCD/Passport or Level 2 VNeID for immediate on-site registration.',
                    'If documents are lost or awaiting re-issue, please provide valid confirmation from competent authorities to arrange stay eligibility.',
                    'The hotel reserves the right to decline room handover if guest details do not match valid documents or registration requirements are unmet.',
                ],
            },
        ],
        faqs: [
            {
                question: 'If I already uploaded my ID online, do I still need the original document?',
                answer:
                    'Yes, please carry your original CCCD/Passport or have Level 2 VNeID ready so our front desk can verify it swiftly upon arrival or during administrative checks.',
            },
            {
                question: 'Do all family members or friends staying with me need to register?',
                answer:
                    'Yes. By residence law, every overnight guest in the room must complete identity registration with the front desk before receiving room keys.',
            },
            {
                question: 'Can I update or delete my uploaded ID images after my stay?',
                answer:
                    'You can update them directly in your ID Profile on the website or contact support at (+84) 1900 8888 99 to request deletion under our privacy policy.',
            },
        ],
    },
    'vietqr-napas': {
        slug: 'vietqr-napas',
        iconKey: 'vietqr',
        title: 'VietQR NAPAS Payment Gateway',
        docCode: 'GH-PAY-02',
        effectiveLabel: 'Effective 2026',
        updatedAt: '01/2026',
        summary:
            '24/7 bank transfer payment via VietQR NAPAS to the official MB Bank corporate account of Grand Hotel & Resorts with 0% card surcharge and direct finance reconciliation.',
        highlights: [
            { label: 'Beneficiary Bank', value: `MB Bank (${HOTEL_BANK_CONFIG.bankId})` },
            { label: 'Account Number', value: HOTEL_BANK_CONFIG.accountNo },
            { label: 'Fee & Availability', value: '0% surcharge · 24/7' },
        ],
        bankTransferInfo: {
            bankName: 'MB Bank (Military Commercial Joint Stock Bank)',
            bankId: HOTEL_BANK_CONFIG.bankId,
            accountNo: HOTEL_BANK_CONFIG.accountNo,
            accountName: HOTEL_BANK_CONFIG.accountName,
            syntaxExample: 'DAT COC <BOOKING CODE>',
        },
        sections: [
            {
                id: 'tai-khoan-thu-huong',
                number: '01',
                title: 'Official Beneficiary Bank Account',
                description:
                    'Grand Hotel & Resorts uses only the corporate account below to accept room deposits and full payments via VietQR NAPAS 24/7.',
                bullets: [
                    `Bank: MB Bank (Military Commercial Joint Stock Bank) — Bank Code: ${HOTEL_BANK_CONFIG.bankId}.`,
                    `Account Number: ${HOTEL_BANK_CONFIG.accountNo} — Account Holder: ${HOTEL_BANK_CONFIG.accountName}.`,
                    'Please verify the exact account holder name in your banking app before confirming; the hotel never collects funds through personal accounts.',
                ],
            },
            {
                id: 'dat-coc-giu-cho',
                number: '02',
                title: 'Deposits & Short-Term Room Hold',
                description:
                    'When submitting an online reservation, the system generates a dynamic VietQR code pre-filled with the exact amount and booking reference.',
                bullets: [
                    'Flexible payment options: pay a 50% deposit or 100% of the stay upfront with 0% card surcharge.',
                    'New bookings are temporarily held during the countdown shown on the VietQR modal to prevent double-booking.',
                    'Scan the dynamic QR code directly in a VietQR/NAPAS 24/7 banking app to auto-fill the amount and syntax DAT COC <BOOKING CODE>.',
                ],
            },
            {
                id: 'doi-soat-xac-nhan',
                number: '03',
                title: 'Reconciliation & Booking Confirmation',
                description:
                    'Every VietQR transfer is recorded in our financial ledger and reconciled transparently before your stay is confirmed.',
                bullets: [
                    'After transferring in your banking app, click the confirmation button in the VietQR modal to submit your payment for verification.',
                    'Our finance team checks actual bank statements and updates the status in real time under My Bookings.',
                    'Electronic receipts and invoices are linked to your booking code and ready at check-out.',
                ],
            },
            {
                id: 'xu-ly-su-co',
                number: '04',
                title: 'Wrong Reference, Expired Holds & Refunds',
                description:
                    'If banking network issues or transfer-note typos occur, our finance team will perform manual reconciliation.',
                bullets: [
                    'If you forgot or mistyped DAT COC <BOOKING CODE>, keep your transfer receipt and contact (+84) 1900 8888 99 or concierge@grandhotel.vn.',
                    'If your hold timer expired after your account was debited, we prioritize statement verification to restore an equivalent room or issue a refund.',
                    'Approved refunds for eligible cancellations/changes are returned to the original source bank account after finance verification.',
                ],
            },
        ],
        faqs: [
            {
                question: 'Is there any surcharge for paying via VietQR NAPAS?',
                answer:
                    'No. Grand Hotel & Resorts charges 0% payment surcharge on all VietQR NAPAS 24/7 transfers to our official MB Bank account.',
            },
            {
                question: 'Can I pay late at night or on weekends?',
                answer:
                    'Yes. VietQR NAPAS runs 24/7 including holidays and weekends. Your request is logged instantly and verified by the on-duty team.',
            },
            {
                question: 'What if I accidentally close the QR modal before completing payment?',
                answer:
                    'While the room hold is still active, open My Bookings in the navigation bar to reopen the exact VietQR payment modal.',
            },
        ],
    },
    'privacy-policy': {
        slug: 'privacy-policy',
        iconKey: 'privacy',
        title: 'Privacy Policy',
        docCode: 'GH-PRV-03',
        effectiveLabel: 'Effective 2026',
        updatedAt: '01/2026',
        summary:
            'Our commitment to safeguarding personal data, securely storing encrypted ID images internally, and using information strictly for hospitality operations at Grand Hotel & Resorts.',
        highlights: [
            { label: 'Scope of Use', value: 'Internal hospitality operations' },
            { label: 'Access Control', value: 'Role-based access & Audit logs' },
            { label: 'Guest Rights', value: 'View, update & request deletion' },
        ],
        sections: [
            {
                id: 'du-lieu-thu-thap',
                number: '01',
                title: 'Personal & Identity Data Collected',
                description:
                    'We collect only the minimum information required for reservations, temporary residence registration, and payment reconciliation.',
                bullets: [
                    'Basic contact information: full name, phone number, email address, date of birth, gender, nationality, and address.',
                    'Identity verification data: CCCD/Passport number, issue date, issuing place, and front/back ID photos voluntarily uploaded to your profile.',
                    'Reservation & transaction data: check-in/out dates, room type, add-on services, and VietQR reconciliation references (never banking PINs or passwords).',
                ],
            },
            {
                id: 'muc-dich-su-dung',
                number: '02',
                title: 'Purpose of Use & No Commercial Sharing',
                description:
                    'All guest data is used solely to deliver your stay experience and comply with statutory hospitality obligations.',
                bullets: [
                    'Processing reservations, verifying check-in/check-out identity, providing add-on services, and issuing invoices.',
                    'Fulfilling mandatory temporary residence reporting to competent authorities under Vietnamese law.',
                    'We strictly do not sell, trade, or share personal details or ID images with third parties for advertising or commercial use.',
                ],
            },
            {
                id: 'luu-tru-bao-mat',
                number: '03',
                title: 'Encrypted Storage, RBAC & Access Monitoring',
                description:
                    'We enforce technical and operational safeguards to prevent unauthorized access or leakage of sensitive identity records.',
                bullets: [
                    'Personal information and ID photos are encrypted and stored internally within the hotel security infrastructure.',
                    'Strict role-based access control ensures only authorized front-desk staff or duty managers can inspect IDs during check-in.',
                    'Every access to sensitive records in the admin portal is captured in internal audit logs for continuous governance.',
                ],
            },
            {
                id: 'quyen-khach-hang',
                number: '04',
                title: 'Access, Correction & Deletion Rights',
                description:
                    'Guests retain full control over their personal profile throughout their relationship with Grand Hotel & Resorts.',
                bullets: [
                    'Access & correction: review, edit details, or replace/remove uploaded ID images directly in your ID Profile.',
                    'Deletion requests: email concierge@grandhotel.vn or call (+84) 1900 8888 99 to request removal after mandatory retention periods end.',
                    'Privacy or suspected unauthorized-access inquiries receive priority response within 24 hours.',
                ],
            },
        ],
        faqs: [
            {
                question: 'Which hotel staff members can view my ID photos?',
                answer:
                    'Only authorized personnel directly handling check-in verification (receptionists, duty managers, administrators), and every view is logged.',
            },
            {
                question: 'Does the hotel store my bank card details or banking password?',
                answer:
                    'No. All VietQR NAPAS transfers occur directly inside your banking app; we only record booking codes, amounts, and reconciliation status.',
            },
            {
                question: 'Who should I contact to request data deletion or submit a privacy concern?',
                answer:
                    'Email concierge@grandhotel.vn or call (+84) 1900 8888 99 with your booking code or registered phone number for prompt verification.',
            },
        ],
    },
};

export const LEGAL_POLICY_LIST = Object.values(LEGAL_POLICIES);

export function getLegalPolicyList(locale = getLocale()) {
    return Object.values(isEnglish(locale) ? LEGAL_POLICIES_EN : LEGAL_POLICIES);
}

export function getPolicyBySlug(slug, locale = getLocale()) {
    if (!slug || typeof slug !== 'string') return null;
    const normalized = slug.trim();
    const source = isEnglish(locale) ? LEGAL_POLICIES_EN : LEGAL_POLICIES;
    return Object.prototype.hasOwnProperty.call(source, normalized)
        ? source[normalized]
        : null;
}
