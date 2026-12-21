import {
    Bathtub,
    IdentificationCard,
    QrCode,
    Sparkle,
    SwimmingPool,
    Television,
    WifiHigh,
    Wind,
} from '@phosphor-icons/react';

export const AVAILABILITY_STATES = new Set([
    'AVAILABLE',
    'HELD',
    'BOOKED',
    'OCCUPIED',
    'CLEANING',
    'MAINTENANCE',
]);

const ROOM_FALLBACK_DESCRIPTIONS = {
    '301': 'Không gian Suite tầng cao sở hữu phòng khách tiếp đón riêng biệt, ban công thoáng rộng đón nắng sớm và nội thất gỗ óc chó kết hợp đá tự nhiên chuẩn 5 sao.',
    '302': 'Phòng Suite thiết kế mở tối ưu tầm nhìn hoàng hôn trên vịnh, tích hợp khu làm việc yên tĩnh, bồn tắm ngâm đá cẩm thạch và trải nghiệm nghỉ dưỡng riêng tư.',
};

export function resolveAvailabilityState(room) {
    if (room?.availabilityState && AVAILABILITY_STATES.has(room.availabilityState)) {
        return room.availabilityState;
    }
    if (room?.status === 'Bảo trì') return 'MAINTENANCE';
    if (room?.status === 'Đang dọn') return 'CLEANING';
    if (room?.status === 'Đang thuê') return 'OCCUPIED';
    if (room?.status === 'Đã đặt') return 'BOOKED';
    if (room?.status === 'Trống') return 'AVAILABLE';
    return 'BOOKED';
}

export function getRoomDescription(room, { compact = false } = {}) {
    if (room?.description) return room.description;
    if (room?.desc) return room.desc;
    const roomIdKey = room?.id != null ? String(room.id) : '';
    if (roomIdKey && ROOM_FALLBACK_DESCRIPTIONS[roomIdKey]) {
        return ROOM_FALLBACK_DESCRIPTIONS[roomIdKey];
    }

    if (compact) {
        if (room?.type === 'Villa') {
            return 'Biệt thự hồ bơi riêng với sân hiên đá tự nhiên và phòng khách mở hướng thẳng ra vịnh biển.';
        }
        if (room?.type === 'Suite') {
            return 'Không gian phòng Suite rộng thoáng đón ánh sáng tự nhiên cùng phòng tiếp khách riêng biệt.';
        }
        return 'Không gian nghỉ dưỡng tối giản vật liệu tự nhiên, cách âm chuẩn 5 sao và đầy đủ tiện nghi lưu trú.';
    }

    const detailFragments = [
        room?.size ? `diện tích ${room.size}` : '',
        room?.beds ? `trang bị ${room.beds.toLowerCase()}` : '',
        room?.view ? `tầm nhìn ${room.view.toLowerCase()}` : '',
    ].filter(Boolean);
    const detailSuffix =
        detailFragments.length > 0 ? ` (${detailFragments.join(', ')}).` : '.';

    if (room?.type === 'Villa') {
        return `Biệt thự nghỉ dưỡng biệt lập với hồ bơi riêng, sân hiên gỗ tự nhiên hướng thẳng ra vịnh biển và không gian phòng khách mở đón trọn ánh sáng ban mai${detailSuffix}`;
    }
    if (room?.type === 'Suite') {
        return `Không gian Suite rộng thoáng với khu vực tiếp khách riêng biệt, ban công toàn cảnh và vật liệu đá tự nhiên cao cấp đạt chuẩn 5 sao${detailSuffix}`;
    }
    if (room?.type === 'Superior') {
        return `Phòng Superior cân bằng hoàn hảo giữa thiết kế tối giản hiện đại, ban công thoáng đãng và trải nghiệm nghỉ dưỡng yên tĩnh tuyệt đối${detailSuffix}`;
    }
    return `Không gian lưu trú tiêu chuẩn 5 sao với vật liệu tự nhiên, hệ thống cách âm tiêu chuẩn quốc tế và đầy đủ tiện nghi nghỉ dưỡng${detailSuffix}`;
}

export function getRoomAmenities(room) {
    const base = [
        { Icon: WifiHigh, label: 'Wi-Fi tốc độ cao riêng biệt' },
        { Icon: Wind, label: 'Điều hòa trung tâm 2 chiều' },
        { Icon: Television, label: 'Smart TV 55" & âm thanh Hi-Fi' },
        { Icon: Bathtub, label: 'Phòng tắm đá tự nhiên & bồn tắm' },
        { Icon: IdentificationCard, label: 'Định danh CCCD điện tử không chờ' },
        { Icon: QrCode, label: 'Thanh toán VietQR NAPAS 0% phụ phí' },
    ];

    if (room?.type === 'Villa') {
        return [
            { Icon: SwimmingPool, label: 'Hồ bơi vô cực riêng & sân hiên gỗ' },
            { Icon: Sparkle, label: 'Quản gia riêng phục vụ 24/7' },
            ...base,
        ];
    }
    if (room?.type === 'Suite') {
        return [
            { Icon: Sparkle, label: 'Phòng khách riêng & bàn làm việc' },
            ...base,
        ];
    }
    return base;
}
