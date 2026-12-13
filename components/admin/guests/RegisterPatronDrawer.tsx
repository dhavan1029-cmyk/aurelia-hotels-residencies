'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type {
    AromaBlend,
    PillowType,
    SovereignTier,
} from '@/app/generated/prisma/client';
import {
    registerPatronAction,
    type RegisterPatronPayload,
} from '@/lib/admin/actions/guestCrmActions';
import { SovereignPhoneInput } from '@/components/hotel/auth/SovereignPhoneInput';
import {
    STRICT_COUNTRY_LIST,
    type CountryIso2,
    type StrictValidationResult,
} from '@/lib/data/phoneValidator';

// ============================================================================
// TYPES
// ============================================================================

export interface MajordomoStaffOption {
    id: string;
    name: string;
    roleTag: string | null;
}

export interface RegisterPatronDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    majordomos?: MajordomoStaffOption[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const TITLE_OPTIONS = ['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Lord', 'Lady', 'H.E.'];

const TIER_OPTIONS: Array<{
    id: SovereignTier;
    label: string;
    sublabel: string;
}> = [
    {
        id: 'EXPLORER',
        label: 'Explorer',
        sublabel: '10% Courtesy',
    },
    {
        id: 'SOVEREIGN_KEY',
        label: 'Sovereign Key',
        sublabel: '15% Courtesy',
    },
    {
        id: 'IMPERIAL_HONORARY',
        label: 'Imperial Honorary',
        sublabel: '20% Courtesy',
    },
];

const AROMA_OPTIONS: Array<{ value: AromaBlend; label: string }> = [
    { value: 'AMALFI_NEROLI_BERGAMOT', label: 'Amalfi Neroli & Bergamot' },
    { value: 'TUSCAN_CYPRESS_CEDAR', label: 'Tuscan Cypress & Cedar' },
    { value: 'ALPINE_JUNIPER', label: 'Alpine Juniper' },
    { value: 'UNSCENTED', label: 'Unscented (Hypoallergenic)' },
];

const PILLOW_OPTIONS: Array<{ value: PillowType; label: string }> = [
    { value: 'ORGANIC_GOOSE_DOWN', label: 'Organic Goose Down' },
    { value: 'BUCKWHEAT', label: 'Buckwheat' },
    { value: 'SILK_LATEX', label: 'Silk Latex' },
    { value: 'HYPOALLERGENIC_MEMORY', label: 'Hypoallergenic Silk' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export function RegisterPatronDrawer({
    isOpen,
    onClose,
    majordomos = [],
}: RegisterPatronDrawerProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    // Section 01 — User Identity
    const [title, setTitle] = useState<string>('Dr.');
    const [firstName, setFirstName] = useState<string>('');
    const [lastName, setLastName] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [phoneCountryIso, setPhoneCountryIso] = useState<CountryIso2>('CH');
    const [phone, setPhone] = useState<string>('');
    const [phoneFormatted, setPhoneFormatted] = useState<string>('');
    const [isPhoneValid, setIsPhoneValid] = useState<boolean>(false);
    const [nationality, setNationality] = useState<CountryIso2>('CH');

    // Section 02 — Sovereign Tier & Majordomo Assignment
    const [sovereignTier, setSovereignTier] =
        useState<SovereignTier>('SOVEREIGN_KEY');
    const [primaryMajordomoStaffId, setPrimaryMajordomoStaffId] =
        useState<string>(majordomos[0]?.id || '');
    const [verbalConciergePin, setVerbalConciergePin] = useState<string>(() =>
        String(Math.floor(1000 + Math.random() * 9000))
    );

    // Section 03 — GuestProfile Sensory & Dietary Baseline
    const [roomAromaBlend, setRoomAromaBlend] = useState<AromaBlend>(
        'AMALFI_NEROLI_BERGAMOT'
    );
    const [preferredPillowLeft, setPreferredPillowLeft] =
        useState<PillowType>('ORGANIC_GOOSE_DOWN');
    const [preferredPillowRight, setPreferredPillowRight] =
        useState<PillowType>('BUCKWHEAT');
    const [dietaryInput, setDietaryInput] = useState<string>('');

    // Feedback
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (!isOpen) return null;

    function handleRegeneratePin() {
        setVerbalConciergePin(String(Math.floor(1000 + Math.random() * 9000)));
    }

    function handlePhoneChange(result: StrictValidationResult) {
        // console.log('Phone input change:', result);
        setPhone(result.rawInput);
        setPhoneCountryIso(result.countryIso);
        setPhoneFormatted(result.e164Formatted);
        setIsPhoneValid(result.isValid);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setErrorMessage(null);
        console.log(phoneFormatted, phoneCountryIso, isPhoneValid);
        if (!firstName.trim() || !lastName.trim()) {
            setErrorMessage('Patron first name and last name are required.');
            return;
        }
        if (!email.trim()) {
            setErrorMessage('Patron email address is required.');
            return;
        }
        if (phone.trim() && !isPhoneValid) {
            setErrorMessage(
                'Please enter a valid direct mobile number for the selected country.'
            );
            return;
        }
        if (!/^\d{4}$/.test(verbalConciergePin.trim())) {
            setErrorMessage('Verbal Concierge PIN must be exactly 4 digits.');
            return;
        }

        const dietaryRestrictions = dietaryInput
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);

        const payload: RegisterPatronPayload = {
            title,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim().toLowerCase(),
            phoneCountryIso,
            phoneNumber: phone.trim() ? phoneFormatted || phone.trim() : null,
            nationality,
            sovereignTier,
            primaryMajordomoStaffId: primaryMajordomoStaffId || null,
            verbalConciergePin: verbalConciergePin.trim(),
            roomAromaBlend,
            preferredPillowLeft,
            preferredPillowRight,
            dietaryRestrictions:
                dietaryRestrictions.length > 0 ? dietaryRestrictions : ['None'],
        };

        startTransition(async () => {
            const res = await registerPatronAction(payload);
            if (!res.success) {
                setErrorMessage(res.message || 'Unable to register patron.');
                return;
            }
            router.refresh();
            onClose();
        });
    }

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end bg-[#1f1e1d]/40 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="register-patron-title"
        >
            {/* Backdrop click */}
            <div className="flex-1" onClick={onClose} />

            {/* Right Slide-Over Drawer */}
            <aside className="relative w-full max-w-135 h-full bg-[#fcf9f4] border-l border-[#e8e4dc] shadow-2xl flex flex-col">
                {/* Drawer Header */}
                <header className="px-7 py-6 border-b border-[#e8e4dc] bg-[#fcf9f4] flex items-start justify-between shrink-0">
                    <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                            Guest CRM &amp; Patron Directory &bull; Induction
                        </p>
                        <h2
                            id="register-patron-title"
                            className="font-serif text-2xl text-[#1f1e1d] tracking-tight"
                        >
                            Register New Patron
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close drawer"
                        className="p-1.5 text-[#6e6a63] hover:text-[#1f1e1d] transition-colors text-lg leading-none cursor-pointer"
                    >
                        &times;
                    </button>
                </header>

                {/* Scrollable Form Body */}
                <form
                    id="register-patron-form"
                    onSubmit={handleSubmit}
                    className="flex-1 overflow-y-auto px-7 py-6 space-y-8"
                >
                    {errorMessage && (
                        <div className="p-3 bg-[#f9ecea] border border-[#d9a8a2] text-xs text-[#8b2c22]">
                            {errorMessage}
                        </div>
                    )}

                    {/* ===================================================== */}
                    {/* 01. PATRON IDENTITY                                   */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                01. Patron Identity
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Dossier
                            </span>
                        </div>

                        <div className="grid grid-cols-12 gap-3">
                            <div className="col-span-4 space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Title
                                </label>
                                <select
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {TITLE_OPTIONS.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-span-4 space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    First Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="Julian"
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>

                            <div className="col-span-4 space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Last Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="Vane"
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="patron@domain.com"
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>

                        <SovereignPhoneInput
                            selectedIso={phoneCountryIso}
                            value={phone}
                            name="phoneNumber"
                            label="Direct Mobile Phone"
                            required={false}
                            disabled={isPending}
                            onChange={handlePhoneChange}
                        />

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Country of Residence
                            </label>
                            <select
                                value={nationality}
                                onChange={(e) =>
                                    setNationality(e.target.value as CountryIso2)
                                }
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {STRICT_COUNTRY_LIST.map((country) => (
                                    <option key={country.iso} value={country.iso}>
                                        {country.name} ({country.iso})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 02. SOVEREIGN TIER & MAJORDOMO ASSIGNMENT             */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                02. Sovereign Tier &amp; Majordomo
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Clearance
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Sovereign Membership Tier
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {TIER_OPTIONS.map((tier) => {
                                    const isActive = sovereignTier === tier.id;
                                    return (
                                        <button
                                            key={tier.id}
                                            type="button"
                                            onClick={() => setSovereignTier(tier.id)}
                                            className={`py-2.5 px-2 text-center border transition-colors cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#1f1e1d] text-[#fcf9f4] border-[#1f1e1d]'
                                                    : 'bg-white text-[#6e6a63] border-[#e8e4dc] hover:border-[#8e763b]'
                                            }`}
                                        >
                                            <span className="block text-[10px] font-mono uppercase tracking-[0.12em]">
                                                {tier.label}
                                            </span>
                                            <span
                                                className={`block text-[9px] mt-0.5 ${
                                                    isActive
                                                        ? 'text-[#d4be8a]'
                                                        : 'text-[#9b958c]'
                                                }`}
                                            >
                                                {tier.sublabel}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Assigned Senior Majordomo
                                </label>
                                <select
                                    value={primaryMajordomoStaffId}
                                    onChange={(e) =>
                                        setPrimaryMajordomoStaffId(e.target.value)
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    <option value="">Unassigned (Enclave Desk)</option>
                                    {majordomos.map((staff) => (
                                        <option key={staff.id} value={staff.id}>
                                            {staff.name}
                                            {staff.roleTag ? ` — ${staff.roleTag}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                        Verbal Concierge PIN
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleRegeneratePin}
                                        className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b] hover:underline cursor-pointer"
                                    >
                                        Regenerate
                                    </button>
                                </div>
                                <input
                                    type="text"
                                    maxLength={4}
                                    value={verbalConciergePin}
                                    onChange={(e) =>
                                        setVerbalConciergePin(
                                            e.target.value.replace(/\D/g, '').slice(0, 4)
                                        )
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono tracking-[0.25em] text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                />
                            </div>
                        </div>
                    </section>

                    {/* ===================================================== */}
                    {/* 03. SENSORY & DIETARY BASELINE                        */}
                    {/* ===================================================== */}
                    <section className="space-y-4">
                        <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                                03. Sensory &amp; Dietary Baseline
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#9b958c]">
                                Staging
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Room Aroma Blend
                            </label>
                            <select
                                value={roomAromaBlend}
                                onChange={(e) =>
                                    setRoomAromaBlend(e.target.value as AromaBlend)
                                }
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                            >
                                {AROMA_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Preferred Pillow (Left)
                                </label>
                                <select
                                    value={preferredPillowLeft}
                                    onChange={(e) =>
                                        setPreferredPillowLeft(
                                            e.target.value as PillowType
                                        )
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {PILLOW_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                    Preferred Pillow (Right)
                                </label>
                                <select
                                    value={preferredPillowRight}
                                    onChange={(e) =>
                                        setPreferredPillowRight(
                                            e.target.value as PillowType
                                        )
                                    }
                                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                                >
                                    {PILLOW_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                                Dietary Restrictions (Comma-Separated)
                            </label>
                            <input
                                type="text"
                                value={dietaryInput}
                                onChange={(e) => setDietaryInput(e.target.value)}
                                placeholder="e.g. Pescatarian, No Shellfish, Gluten-Free"
                                className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                            />
                        </div>
                    </section>
                </form>

                {/* Sticky Footer */}
                <footer className="px-7 py-5 border-t border-[#e8e4dc] bg-[#f6f3ee] flex items-center justify-between gap-4 shrink-0">
                    <div>
                        <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#6e6a63]">
                            Folio Issuance
                        </p>
                        <p className="text-xs font-mono text-[#1f1e1d]">
                            Auto-generates Sovereign Key &amp; PIN
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPending}
                            className="px-4 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-white border border-[#e8e4dc] text-[#1f1e1d] hover:border-[#1f1e1d] transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="register-patron-form"
                            disabled={isPending}
                            className="px-5 py-2.5 text-[10px] font-mono uppercase tracking-[0.16em] bg-[#1f1e1d] text-[#fcf9f4] hover:bg-[#33312f] transition-colors disabled:opacity-60 cursor-pointer"
                        >
                            {isPending ? 'Inscribing...' : 'Register Patron'}
                        </button>
                    </div>
                </footer>
            </aside>
        </div>
    );
}

export default RegisterPatronDrawer;
