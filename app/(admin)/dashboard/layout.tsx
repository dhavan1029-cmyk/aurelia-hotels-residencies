import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/hotel/actions/auth';
import { prisma } from '@/lib/config/prisma';
import { DashboardSidebar } from '@/components/admin/dashboard/DashboardSidebar';
import '../../globals.css';

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // const user = await getAuthenticatedUser();

    // if (!user) {
    //     redirect('/login?callbackUrl=/dashboard');
    // }

    // if (user.role !== 'STAFF' && user.role !== 'SUPER_ADMIN') {
    //     redirect('/profile');
    // }

    // const staffName =
    //     `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
    //     'Operations Officer';
    // const staffRole = user.role;

    const now = new Date();
    const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const [sanctuary, pendingArrivalsCount, housekeepingAlertsCount] =
        await Promise.all([
            prisma.sanctuary.findFirst({
                select: { name: true, code: true },
                orderBy: { createdAt: 'asc' },
            }),
            prisma.booking.count({
                where: {
                    checkInDate: {
                        gte: startOfToday,
                        lt: endOfToday,
                    },
                    status: 'CONFIRMED',
                },
            }),
            prisma.roomUnit.count({
                where: {
                    status: {
                        in: ['DIRTY_DEPARTURE', 'TOUCH_UP_REQUIRED', 'OUT_OF_ORDER'],
                    },
                },
            }),
        ]);

    return (
        <html lang="en">
            <body className="min-h-screen bg-[#f6f3ee] text-[#1f1e1d] flex flex-col lg:flex-row">
                <DashboardSidebar
                    staffName={'Matteo Bellini'}
                    staffRole={'Operations Officer'}
                    sanctuaryName={sanctuary?.name || 'Aurelia Positano'}
                    sanctuaryCode={sanctuary?.code || 'POS-01'}
                    pendingArrivalsCount={pendingArrivalsCount}
                    housekeepingAlertsCount={housekeepingAlertsCount}
                />
                <div className="flex-1 min-w-0 flex flex-col">{children}</div>
            </body>
        </html>
    );
}

