'use client';

import React from 'react';

export interface ManualReservationPatronOption {
    id: string;
    sovereignKeyNumber: string | null;
    email: string;
    name: string | null;
    honorific: string | null;
    phone: string | null;
    sovereignTier: string;
}

const HONORIFIC_OPTIONS = ['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Lord', 'Lady', 'H.E.'];

export interface ManualReservationPatronSectionProps {
    patronSearch: string;
    onPatronSearchChange: (val: string) => void;
    selectedPatronId: string | null;
    matchingPatrons: ManualReservationPatronOption[];
    onSelectPatron: (patron: ManualReservationPatronOption) => void;
    onClearPatron: () => void;
    honorific: string;
    onHonorificChange: (val: string) => void;
    fullName: string;
    onFullNameChange: (val: string) => void;
    email: string;
    onEmailChange: (val: string) => void;
    phone: string;
    onPhoneChange: (val: string) => void;
}

export function ManualReservationPatronSection({
    patronSearch,
    onPatronSearchChange,
    selectedPatronId,
    matchingPatrons,
    onSelectPatron,
    onClearPatron,
    honorific,
    onHonorificChange,
    fullName,
    onFullNameChange,
    email,
    onEmailChange,
    phone,
    onPhoneChange,
}: ManualReservationPatronSectionProps) {

    console.log(selectedPatronId, matchingPatrons);

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#e8e4dc] pb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8e763b]">
                    02. Patron Lookup or Quick-Create
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8e763b]">
                    {selectedPatronId ? 'Linked Patron' : '+ Quick-Create Active'}
                </span>
            </div>

            <div className="relative space-y-1.5">
                <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                        Search Existing Patron (Sovereign Key / Email)
                    </label>
                    {selectedPatronId && (
                        <button
                            type="button"
                            onClick={onClearPatron}
                            className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8e763b] hover:underline"
                        >
                            Clear
                        </button>
                    )}
                </div>
                <input
                    type="text"
                    value={patronSearch}
                    onChange={(e) => onPatronSearchChange(e.target.value)}
                    placeholder="e.g. AUR-00492 or a.thorne@oxford-fellows.ac.uk"
                    className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                />

                {matchingPatrons.length > 0 && !selectedPatronId && (
                    <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#e8e4dc] shadow-lg divide-y divide-[#f1ede6]">
                        {matchingPatrons.map((p) => (
                            <li key={p.id}>
                                <button
                                    type="button"
                                    onClick={() => onSelectPatron(p)}
                                    className="w-full text-left px-3 py-2 hover:bg-[#f6f3ee] transition-colors flex items-center justify-between"
                                >
                                    <div>
                                        <p className="text-xs font-medium text-[#1f1e1d]">
                                            {p.honorific ? `${p.honorific} ` : ''}
                                            {p.name || p.email}
                                        </p>
                                        <p className="text-[10px] font-mono text-[#6e6a63]">
                                            {p.email}
                                        </p>
                                    </div>
                                    {p.sovereignKeyNumber && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#f6f3ee] border border-[#e8e4dc] text-[#8e763b]">
                                            {p.sovereignKeyNumber}
                                        </span>
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className="grid grid-cols-12 gap-3">
                <div className="col-span-4 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                        Honorific
                    </label>
                    <select
                        value={honorific}
                        onChange={(e) => onHonorificChange(e.target.value)}
                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] focus:outline-none focus:border-[#8e763b]"
                    >
                        {HONORIFIC_OPTIONS.map((h) => (
                            <option key={h} value={h}>
                                {h}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="col-span-8 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                        Full Name
                    </label>
                    <input
                        type="text"
                        required={!selectedPatronId}
                        value={fullName}
                        onChange={(e) => onFullNameChange(e.target.value)}
                        placeholder="e.g. Alistair Thorne"
                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                        Email Address
                    </label>
                    <input
                        type="email"
                        required={!selectedPatronId}
                        value={email}
                        onChange={(e) => onEmailChange(e.target.value)}
                        placeholder="patron@domain.com"
                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#6e6a63]">
                        Direct Mobile Phone
                    </label>
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => onPhoneChange(e.target.value)}
                        placeholder="+44 7911 000000"
                        className="w-full bg-white border border-[#e8e4dc] px-3 py-2.5 text-xs font-mono text-[#1f1e1d] placeholder:text-[#aba59b] focus:outline-none focus:border-[#8e763b]"
                    />
                </div>
            </div>
        </section>
    );
}

