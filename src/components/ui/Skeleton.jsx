import React from 'react';

const ROUNDED_CLASSES = {
    control: 'rounded-control',
    card: 'rounded-card',
    full: 'rounded-full',
};

export function SkeletonBlock({ className = '', rounded = 'control' }) {
    const roundedCls = ROUNDED_CLASSES[rounded] || ROUNDED_CLASSES.control;
    return <div aria-hidden="true" className={`skeleton-shimmer ${roundedCls} ${className}`} />;
}

const ROW_WIDTH_CYCLES = [
    ['w-14', 'w-40', 'w-24', 'w-28', 'w-20', 'w-24'],
    ['w-12', 'w-36', 'w-28', 'w-24', 'w-24', 'w-20'],
    ['w-16', 'w-44', 'w-24', 'w-32', 'w-20', 'w-24'],
    ['w-14', 'w-32', 'w-24', 'w-20', 'w-24', 'w-24'],
];

export function TableSkeletonRows({ rows = 5, columns = 6 }) {
    const safeRows = Math.max(1, rows);
    const safeCols = Math.max(1, columns);

    return (
        <>
            {Array.from({ length: safeRows }).map((_, rowIdx) => {
                const cycle = ROW_WIDTH_CYCLES[rowIdx % ROW_WIDTH_CYCLES.length];
                return (
                    <tr
                        key={`skeleton-row-${rowIdx}`}
                        aria-hidden="true"
                        className="border-b border-hairline last:border-b-0"
                    >
                        {Array.from({ length: safeCols }).map((__, colIdx) => {
                            const widthCls = cycle[colIdx % cycle.length];

                            if (colIdx === 0) {
                                return (
                                    <td key={`cell-${rowIdx}-${colIdx}`} className="px-4 py-3.5">
                                        <SkeletonBlock className={`h-4 ${widthCls}`} />
                                    </td>
                                );
                            }

                            if (colIdx === 1) {
                                return (
                                    <td key={`cell-${rowIdx}-${colIdx}`} className="px-4 py-3.5">
                                        <div className="flex flex-col gap-1.5">
                                            <SkeletonBlock className={`h-4 ${widthCls}`} />
                                            <SkeletonBlock className="h-3 w-28" />
                                        </div>
                                    </td>
                                );
                            }

                            if (safeCols >= 3 && colIdx === safeCols - 1) {
                                return (
                                    <td key={`cell-${rowIdx}-${colIdx}`} className="px-4 py-3.5">
                                        <div className="flex justify-end">
                                            <SkeletonBlock className="h-9 w-24" />
                                        </div>
                                    </td>
                                );
                            }

                            if (safeCols >= 4 && colIdx === safeCols - 2) {
                                return (
                                    <td key={`cell-${rowIdx}-${colIdx}`} className="px-4 py-3.5">
                                        <SkeletonBlock className="h-6 w-24" rounded="full" />
                                    </td>
                                );
                            }

                            return (
                                <td key={`cell-${rowIdx}-${colIdx}`} className="px-4 py-3.5">
                                    <SkeletonBlock className={`h-4 ${widthCls}`} />
                                </td>
                            );
                        })}
                    </tr>
                );
            })}
        </>
    );
}

export function RoomCardSkeleton({ featured = false, className = '' }) {
    if (featured) {
        return (
            <div
                aria-hidden="true"
                className={[
                    'bg-surface border border-hairline rounded-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-card',
                    className,
                ]
                    .filter(Boolean)
                    .join(' ')}
            >
                <div className="lg:col-span-7">
                    <SkeletonBlock className="w-full h-full min-h-[280px] lg:min-h-[380px] rounded-none" />
                </div>
                <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-3">
                            <SkeletonBlock className="h-3.5 w-28" />
                            <SkeletonBlock className="h-6 w-20" rounded="full" />
                        </div>
                        <SkeletonBlock className="h-7 w-3/4" />
                        <div className="flex flex-col gap-2">
                            <SkeletonBlock className="h-4 w-full" />
                            <SkeletonBlock className="h-4 w-5/6" />
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <SkeletonBlock className="h-4 w-24" />
                            <SkeletonBlock className="h-4 w-20" />
                            <SkeletonBlock className="h-4 w-24" />
                            <SkeletonBlock className="h-4 w-28" />
                        </div>
                    </div>
                    <div className="pt-4 border-t border-hairline flex items-center justify-between gap-4">
                        <SkeletonBlock className="h-6 w-32" />
                        <SkeletonBlock className="h-[44px] w-28" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            aria-hidden="true"
            className={[
                'bg-surface border border-hairline rounded-card overflow-hidden flex flex-col justify-between shadow-card',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            <div>
                <SkeletonBlock className="w-full aspect-[16/10] rounded-none" />
                <div className="p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-3">
                        <SkeletonBlock className="h-3.5 w-24" />
                        <SkeletonBlock className="h-6 w-20" rounded="full" />
                    </div>
                    <SkeletonBlock className="h-6 w-2/3" />
                    <div className="grid grid-cols-2 gap-3">
                        <SkeletonBlock className="h-4 w-24" />
                        <SkeletonBlock className="h-4 w-20" />
                        <SkeletonBlock className="h-4 w-24" />
                        <SkeletonBlock className="h-4 w-28" />
                    </div>
                </div>
            </div>
            <div className="px-6 py-4 border-t border-hairline flex items-center justify-between gap-4">
                <SkeletonBlock className="h-5 w-28" />
                <SkeletonBlock className="h-[44px] w-28" />
            </div>
        </div>
    );
}

export default SkeletonBlock;
