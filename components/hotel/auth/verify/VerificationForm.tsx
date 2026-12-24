'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BiometricPasskeyButton } from './BiometricPasskeyButton';
import { CipherOtpInput } from './CipherOtpInput';
import { ResendCountdownTimer } from './ResendCountdownTimer';
import { VerificationPageData } from './VerificationHeader';
import { verifyOtp } from '@/lib/hotel/actions/auth';
import { verifyRegisterOtpAction } from '@/lib/hotel/actions/register';
import { verifyCheckoutOtpAction } from '@/lib/hotel/actions/checkout';
import { verifyExperienceCheckoutOtpAction } from '@/lib/hotel/actions/bookExperience';

export interface VerificationFormProps {
    data: VerificationPageData['verificationForm'];
    attempts: number;
    initialExpiresAt: string;
    className?: string;
}

export function VerificationForm({
    data,
    initialExpiresAt,
    className = '',
}: VerificationFormProps) {
    const {
        passkeyButtonLabel,
        passkeySubLabel,
        submitButtonLabel,
    } = data;

    const router = useRouter();
    const searchParams = useSearchParams();
    const isCheckoutMode = searchParams.get('mode') === 'checkout'
    const isExperienceCheckoutMode = searchParams.get('mode') === 'experience_checkout'
    const isRegisterMode = searchParams.get('mode') === 'register';
    const rawRedirect = searchParams.get('redirect');
    const safeRedirectTarget =
        rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
            ? rawRedirect
            : null;

    const [cipherCode, setCipherCode] = useState<string>('');
    const [isVerifying, setIsVerifying] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [isExpired, setIsExpired] = useState<boolean>(false);
    const [expiresAt, setExpiresAt] = useState<string>(initialExpiresAt);

    async function executeVerification(codeToVerify: string) {
        if (codeToVerify.length < 6 || isVerifying) return;

        setIsVerifying(true);
        setError('');

        try {
            // Mode-sensitive dispatch: Registration vs. Login
            const res = 
                isRegisterMode ? await verifyRegisterOtpAction(codeToVerify) : isCheckoutMode ? await verifyCheckoutOtpAction(codeToVerify) : isExperienceCheckoutMode ? await verifyExperienceCheckoutOtpAction(codeToVerify) : await verifyOtp(codeToVerify)

            if (res.success) {

                // 1. Auth / Register OTP flow (VerifyOtpResult)
                if ('role' in res && (res.role === 'STAFF' || res.role === 'SUPER_ADMIN')) {
                    router.push('/dashboard');
                    return;
                }

                // 2. Checkout OTP flow (ConfirmReservationActionResult)
                if ('redirectUrl' in res && res.redirectUrl) {
                    router.push(res.redirectUrl);
                    return;
                }
            
                if ('sovereignKeyNumber' in res && res.sovereignKeyNumber && isRegisterMode) {
                    router.push(`/register/welcome?folio=${encodeURIComponent(res.sovereignKeyNumber)}`);
                    return;
                }
            
                router.push('/profile');
                return;
            }

            // Error branch
            if ('expired' in res && res.expired) {
                setIsExpired(true);
                setCipherCode('');
            }
            setError(res.message || 'Verification failed. Please try again.');
        } catch (err: unknown) {
            console.error('Error during OTP verification:', err);
            setError(
                'A transmission error occurred. Please verify your connection or request a fresh token.'
            );
        } finally {
            setIsVerifying(false);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        executeVerification(cipherCode);
    }

    function handleCodeChange(code: string) {
        setCipherCode(code);
        if (error) {
            setError('');
        }
        // Ergonomic auto-submit when all 6 digits are typed or pasted
        if (code.length === 6) {
            executeVerification(code);
        }
    }

    const isComplete = cipherCode.length === 6;

    return (
        <form
            onSubmit={handleSubmit}
            className={`w-full space-y-6 select-none ${className}`}
        >
            {/* 1. EDITORIAL LUXURY ERROR / ADVISORY NOTIFICATION */}
            {error && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="p-4 rounded-2xl bg-[#faf3f0] border border-[#ecd5cf] text-[#8c3126] shadow-2xs space-y-1.5 transition-all duration-300 animate-in fade-in slide-in-from-top-2"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8c3126] animate-pulse" />
                            <span className="text-[9px] font-mono font-semibold uppercase tracking-[0.24em] text-[#8c3126]">
                                SECURITY PROTOCOL ADVISORY
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setError('')}
                            className="text-[11px] font-mono text-[#8c3126]/60 hover:text-[#8c3126] transition-colors p-0.5 cursor-pointer"
                            aria-label="Dismiss error"
                        >
                            ✕
                        </button>
                    </div>

                    <p className="text-xs font-sans font-light leading-relaxed text-[#68241b]">
                        {error}
                    </p>
                </div>
            )}

            {/* 2. 6-DIGIT CERAMIC OTP INPUT GRID */}
            <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-[#78756d]">
                    <span>CONFIDENTIAL 6-DIGIT CIPHER</span>
                    <span className="text-[#8e763b]">SWISS FADP RATIFIED</span>
                </div>

                <CipherOtpInput
                    value={cipherCode}
                    onCodeChange={handleCodeChange}
                />
            </div>

            {/* 3. BIOMETRIC WEBAUTHN / FACE ID PASSKEY BUTTON */}
            {!isRegisterMode && (
                <BiometricPasskeyButton
                    label={passkeyButtonLabel}
                    subLabel={passkeySubLabel}
                    onSuccess={() =>
                        router.push(
                            safeRedirectTarget || '/profile?verified=true&biometric=fido2'
                        )
                    }
                />
            )}

            {/* 4. RESEND COUNTDOWN & TELEPHONE DESK */}
            <ResendCountdownTimer
                expiresAt={expiresAt}
                isExpired={isExpired}
                onResendSuccess={(newExpiresAt) => {
                    setExpiresAt(newExpiresAt);
                    setIsExpired(false);
                    setCipherCode('');
                    setError('');
                }}
            />

            {/* 5. PRIMARY SUBMISSION CTA BUTTON */}
            <button
                type="submit"
                disabled={isVerifying || !isComplete}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 bg-[#1f1e1d] hover:bg-[#343230] text-white font-sans text-xs font-semibold uppercase tracking-[0.24em] transition-all shadow-md active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed group cursor-pointer"
            >
                {isVerifying ? (
                    <>
                        <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        <span>VALIDATING CIPHER SIGNATURE...</span>
                    </>
                ) : (
                    <>
                        <span>
                            {isRegisterMode
                                ? 'RATIFY & SEAL SOVEREIGN FOLIO'
                                : submitButtonLabel || 'AUTHENTICATE & ENTER SANCTUARY'}
                        </span>
                        <span className="transform transition-transform duration-300 group-hover:translate-x-1 font-normal">
                            →
                        </span>
                    </>
                )}
            </button>

            {/* Sub-strip Security Clearance Pill */}
            <div className="pt-2 flex items-center justify-center gap-2 text-[9.5px] font-mono uppercase tracking-[0.2em] text-[#8e8a82]">
                <svg
                    className="w-3.5 h-3.5 text-[#8e763b] shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>LEVEL IV CONFIDENTIALITY • 256-BIT ATTESTATION</span>
            </div>
        </form>
    );
}

