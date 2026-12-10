import os
import re

with open('src/index.css', 'r', encoding='utf-8-sig') as f:
    css_content = re.sub(r'</?style>', '', f.read(), flags=re.IGNORECASE)

def clean_source(file_path):
    with open(file_path, 'r', encoding='utf-8-sig') as f:
        content = f.read()
    lines = content.split('\n')
    filtered = []
    in_import = False
    for line in lines:
        stripped = line.strip()
        # Skip single-line and multi-line import blocks
        if in_import:
            if re.search(r'\bfrom\s+[\'"][^\'"]+[\'"]\s*;?\s*$', stripped) or re.match(r'^[\'"][^\'"]+[\'"]\s*;?\s*$', stripped):
                in_import = False
            continue
        if stripped.startswith('import '):
            is_single_line = (
                re.match(r'^import\s+[\'"][^\'"]+[\'"]\s*;?\s*$', stripped)
                or re.search(r'\bfrom\s+[\'"][^\'"]+[\'"]\s*;?\s*$', stripped)
            )
            if not is_single_line:
                in_import = True
            continue
        if stripped.startswith('from ') and 'import ' in stripped:
            continue
        # Replace export default function / export default
        if stripped.startswith('export default function '):
            line = line.replace('export default function ', 'function ')
        elif stripped.startswith('export default '):
            line = line.replace('export default ', '')
        # Replace export const / export function
        if line.startswith('export const '):
            line = line.replace('export const ', 'const ')
        elif line.startswith('export function '):
            line = line.replace('export function ', 'function ')
        filtered.append(line)
    return '\n'.join(filtered)

# Read Model layer
models_code = '\n\n'.join([
    clean_source('src/models/StorageService.js'),
    clean_source('src/models/ApiService.js'),
    clean_source('src/models/RoomModel.js'),
    clean_source('src/models/BookingModel.js'),
    clean_source('src/models/UserModel.js'),
    clean_source('src/models/TransactionModel.js'),
    clean_source('src/models/RevenueModel.js')
])

# Read Controller layer
controller_code = clean_source('src/controllers/useHotelController.js')

# Read View layer
views_code = '\n\n'.join([
    clean_source('src/views/common/ToastView.jsx'),
    clean_source('src/views/common/PaginationView.jsx'),
    clean_source('src/views/landing/NavbarView.jsx'),
    clean_source('src/views/landing/HeroView.jsx'),
    clean_source('src/views/landing/LandingRoomsView.jsx'),
    clean_source('src/views/landing/FooterView.jsx'),
    clean_source('src/views/admin/AdminSidebarView.jsx'),
    clean_source('src/views/admin/AdminTopbarView.jsx'),
    clean_source('src/views/admin/DashboardView.jsx'),
    clean_source('src/views/admin/RoomsView.jsx'),
    clean_source('src/views/admin/BookingsView.jsx'),
    clean_source('src/views/admin/LedgerView.jsx'),
    clean_source('src/views/admin/StaffView.jsx'),
    clean_source('src/views/admin/PermissionsView.jsx'),
    clean_source('src/views/modals/ModalsView.jsx')
])

# Read Root App View
app_code = clean_source('src/App.jsx')

react_html_template = f"""<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Grand Hotel & Resorts | Quản Lý Khách Sạn & CCCD (React MVC Architecture)</title>
    
    <!-- Google Fonts & Font Awesome Icons -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" integrity="sha384-t1nt8BQoYMLFN5p42tRAtuAAFQaCQODekUVeKKZrEnEyp4H2R0RHFz0KWpmj7i8g" crossorigin="anonymous">
    
    <!-- Chart.js & SheetJS (Excel Export) Thư Viện Chuyên Dụng 5 Sao -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js" integrity="sha384-9nhczxUqK87bcKHh20fSQcTGD4qq5GhayNYSYWqwBkINBhOfQLg/P5HG5lF1urn4" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js" integrity="sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw" crossorigin="anonymous"></script>

    <!-- React 18, ReactDOM & Babel Standalone (Zero-Install: Chạy trực tiếp React MVC không cần cài thư viện npm) -->
    <script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous"></script>
    <script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous"></script>
    <script src="https://unpkg.com/@babel/standalone@7.24.7/babel.min.js" integrity="sha384-AISI5AuDG6E8DeEiFMVB3rGQxhZt24OU0avMp+GMV64+tpnA3+Z6F5MT0f96iPva" crossorigin="anonymous"></script>

    <style>
{css_content}
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        // React Core Hooks
        const {{ useState, useEffect, useRef, useMemo, useCallback }} = React;

        // ====================================================================
        // MODEL LAYER (Dữ liệu, Thực thể & Dịch vụ lưu trữ)
        // ====================================================================
        {models_code}

        // ====================================================================
        // CONTROLLER LAYER (Bộ điều khiển nghiệp vụ & Điều phối trạng thái)
        // ====================================================================
        {controller_code}

        // ====================================================================
        // VIEW LAYER (Giao diện hiển thị người dùng & Quản trị)
        // ====================================================================
        {views_code}

        // ====================================================================
        // ROOT COMPONENT & MOUNT
        // ====================================================================
        {app_code}

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<App />);
    </script>
</body>
</html>
"""

with open('react.html', 'w', encoding='utf-8') as f:
    f.write(react_html_template)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(react_html_template)

print("Generated react.html and index.html successfully with MVC Architecture!")
