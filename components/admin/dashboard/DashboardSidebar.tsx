'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { logoutUser } from '@/lib/hotel/actions/auth';

export interface DashboardNavItem {
    label: string;
    href: string;
    badge?: string | number;
    section: 'OPERATIONS' | 'MANAGEMENT';
}

export interface DashboardSidebarProps {
    sanctuaryName?: string;
    sanctuaryCode?: string;
    staffName?: string;
    staffRole?: string;
    pendingArrivalsCount?: number;
    housekeepingAlertsCount?: number;
}

export function DashboardSidebar({
    sanctuaryName = 'Sanctuary Positano',
    sanctuaryCode = 'POS-01',
    staffName = 'Matteo Bellini',
    staffRole = 'Senior Majordomo',
    pendingArrivalsCount,
    housekeepingAlertsCount,
}: DashboardSidebarProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const navItems: DashboardNavItem[] = [
        {
            label: 'Reservations Manifest',
            href: '/dashboard',
            badge: pendingArrivalsCount,
            section: 'OPERATIONS',
        },
        {
            label: 'Tape Chart & Rooms',
            href: '/dashboard/tape-chart',
            section: 'OPERATIONS',
        },
        {
            label: 'Housekeeping Matrix',
            href: '/dashboard/housekeeping',
            badge: housekeepingAlertsCount,
            section: 'OPERATIONS',
        },
        {
            label: 'Guest CRM & Patrons',
            href: '/dashboard/guests',
            section: 'MANAGEMENT',
        },
        {
            label: 'Dynamic Yield & Rates',
            href: '/dashboard/pricing',
            section: 'MANAGEMENT',
        },
        {
            label: 'Concierge Dispatch',
            href: '/dashboard/concierge',
            section: 'MANAGEMENT',
        },
    ];

    const operationsItems = navItems.filter(function (item) {
        return item.section === 'OPERATIONS';
    });

    const managementItems = navItems.filter(function (item) {
        return item.section === 'MANAGEMENT';
    });

    const initials = staffName
        .split(' ')
        .map(function (part) {
            return part.charAt(0).toUpperCase();
        })
        .slice(0, 2)
        .join('');

    function isActiveRoute(href: string): boolean {
        if (href === '/dashboard') {
            return pathname === '/dashboard';
        }
        return pathname.startsWith(href);
    }

    async function handleAdminLogout() {
        if (isLoggingOut) return;
        setIsLoggingOut(true);

        try {
            const result = await logoutUser();
            if (result.success) {
                setMobileOpen(false);
                router.push('/login');
                router.refresh();
            } else {
                setIsLoggingOut(false);
            }
        } catch (error) {
            console.error('Admin logout error:', error);
            setIsLoggingOut(false);
        }
    }

    function renderNavLink(item: DashboardNavItem) {
        const active = isActiveRoute(item.href);

        return (
            <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-sans transition-colors border-l-2 ${
                    active
                        ? 'bg-[#2a2826] border-l-[#bfa76f] text-[#fcf9f4] font-medium'
                        : 'border-l-transparent text-[#a8a298] hover:bg-[#23211f] hover:text-[#fcf9f4]'
                }`}
            >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                        className={`px-1.5 py-0.5 text-[9.5px] font-mono ${
                            active
                                ? 'bg-[#bfa76f] text-[#181716]'
                                : 'bg-[#2a2826] text-[#bfa76f]'
                        }`}
                    >
                        {item.badge}
                    </span>
                )}
            </Link>
        );
    }

    return (
        <>
            {/* Mobile Top Toggle Bar */}
            <div className="lg:hidden flex items-center justify-between bg-[#181716] border-b border-[#2e2c29] px-4 py-3">
                <Link href="/dashboard" className="flex items-center">
                    <Image
                        src="/aurelia-logo-dark.png"
                        alt="Aurelia Hotels & Residences"
                        width={140}
                        height={40}
                        className="h-8 w-auto object-contain"
                        priority
                    />
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle operations navigation"
                    className="px-3 py-1.5 border border-[#3a3733] bg-[#23211f] text-[10px] font-mono uppercase tracking-[0.14em] text-[#fcf9f4]"
                >
                    {mobileOpen ? 'Close' : 'Menu'}
                </button>
            </div>

            {/* Mobile Backdrop */}
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                    className="fixed inset-0 z-40 bg-black/60 lg:hidden"
                />
            )}

            {/* Sidebar Rail */}
            <aside
                aria-label="Operations Navigation"
                className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-[#181716] border-r border-[#2e2c29] flex flex-col justify-between transition-transform duration-200 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                }`}
            >
                <div className="overflow-y-auto">
                    {/* Brand Masthead */}
                    <div className="px-6 py-5 border-b border-[#2e2c29]">
                        <Link href="/dashboard" className="block space-y-2">
                            <Image
                                src="/aurelia-logo-dark.png"
                                alt="Aurelia Hotels & Residences"
                                width={160}
                                height={46}
                                className="h-9 w-auto object-contain"
                                priority
                            />
                            <span className="text-[9.5px] font-mono uppercase tracking-[0.18em] text-[#bfa76f] block">
                                Operations &amp; PMS
                            </span>
                        </Link>
                    </div>

                    {/* Active Sanctuary Pill */}
                    <div className="px-4 py-4 border-b border-[#2e2c29]">
                        <div className="bg-[#23211f] border border-[#2e2c29] px-3.5 py-2.5 space-y-0.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#8c867c]">
                                    ACTIVE ENCLAVE
                                </span>
                                <span className="text-[9.5px] font-mono text-[#bfa76f]">
                                    {sanctuaryCode}
                                </span>
                            </div>
                            <p className="text-xs font-medium text-[#fcf9f4] truncate">
                                {sanctuaryName}
                            </p>
                        </div>
                    </div>

                    {/* Navigation Groups */}
                    <nav className="px-3 py-5 space-y-6">
                        <div className="space-y-1">
                            <p className="px-3.5 pb-1.5 text-[9.5px] font-mono uppercase tracking-[0.18em] text-[#8c867c]">
                                OPERATIONS
                            </p>
                            {operationsItems.map(renderNavLink)}
                        </div>

                        <div className="space-y-1">
                            <p className="px-3.5 pb-1.5 text-[9.5px] font-mono uppercase tracking-[0.18em] text-[#8c867c]">
                                MANAGEMENT
                            </p>
                            {managementItems.map(renderNavLink)}
                        </div>
                    </nav>
                </div>

                {/* Bottom Staff, Return to Guest Site & Sign Out */}
                <div className="p-4 border-t border-[#2e2c29] space-y-2.5 bg-[#181716]">
                    <div className="flex items-center gap-3 px-2 pb-1">
                        <div className="w-8 h-8 bg-[#2a2826] border border-[#3a3733] text-[#fcf9f4] flex items-center justify-center font-serif text-xs shrink-0">
                            {initials || 'MB'}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-[#fcf9f4] truncate">
                                {staffName}
                            </p>
                            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#bfa76f] truncate">
                                {staffRole}
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/"
                        className="block w-full text-center py-2 border border-[#3a3733] bg-[#23211f] text-[10px] font-mono uppercase tracking-[0.14em] text-[#d6d0c4] hover:border-[#bfa76f] hover:text-[#fcf9f4] transition-colors"
                    >
                        &larr; Guest Sanctuary
                    </Link>

                    <button
                        type="button"
                        onClick={handleAdminLogout}
                        disabled={isLoggingOut}
                        className="block w-full text-center py-2 border border-[#3a3733] bg-[#181716] text-[10px] font-mono uppercase tracking-[0.14em] text-[#a8a298] hover:bg-[#bfa76f] hover:text-[#181716] hover:border-[#bfa76f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoggingOut ? 'Ending Session...' : 'Sign Out'}
                    </button>
                </div>
            </aside>
        </>
    );
}

export default DashboardSidebar;