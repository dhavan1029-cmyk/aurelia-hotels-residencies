export interface OtpEmailTemplateParams {
    heading: string;
    greeting?: string;
    intro: string;
    cipherLabel: string;
    otpCode: string;
    expiryMinutes?: number;
    footerNote?: string;
    signOffTeam?: string;
}

export interface OtpEmailContent {
    html: string;
    text: string;
}

export function buildAureliaOtpEmail({
    heading,
    greeting,
    intro,
    cipherLabel,
    otpCode,
    expiryMinutes = 5,
    footerNote,
    signOffTeam = 'Aurelia Curatorial Council',
}: OtpEmailTemplateParams): OtpEmailContent {
    const resolvedFooterNote =
        footerNote ||
        `For your privacy, this cipher expires in ${expiryMinutes} minutes. If you did not request this, you may safely disregard this correspondence.`;

    const greetingText = greeting ? `${greeting}\n\n` : '';
    const text = `${greetingText}${intro}\n\n${cipherLabel}: ${otpCode}\n\n${resolvedFooterNote}\n\nWith unhurried regards,\n${signOffTeam}`;

    const greetingHtml = greeting
        ? `<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #1f1e1d;">${greeting}</p>`
        : '';

    const html = `
        <div style="margin: 0; padding: 40px 16px; background-color: #f6f3ee; font-family: Georgia, 'Times New Roman', serif; color: #1f1e1d;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; margin: 0 auto; background-color: #fcf9f4; border: 1px solid #e8e4dc;">
                <tr>
                    <td style="padding: 36px 40px 24px 40px; border-bottom: 1px solid #e8e4dc;">
                        <p style="margin: 0; font-family: Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 0.28em; text-transform: uppercase; color: #8e763b;">
                            Aurelia Hotels &amp; Residences
                        </p>
                        <h1 style="margin: 12px 0 0 0; font-size: 24px; font-weight: normal; letter-spacing: 0.02em; color: #1f1e1d;">
                            ${heading}
                        </h1>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 32px 40px;">
                        ${greetingHtml}
                        <p style="margin: 0 0 28px 0; font-family: Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.65; color: #636059;">
                            ${intro}
                        </p>
                        <div style="background-color: #f6f3ee; border: 1px solid #e8e4dc; padding: 22px 24px; text-align: center; margin-bottom: 28px;">
                            <p style="margin: 0 0 8px 0; font-family: Helvetica, Arial, sans-serif; font-size: 9px; letter-spacing: 0.24em; text-transform: uppercase; color: #8c867c;">
                                ${cipherLabel}
                            </p>
                            <p style="margin: 0; font-family: 'Courier New', Courier, monospace; font-size: 30px; letter-spacing: 0.35em; font-weight: bold; color: #1f1e1d;">
                                ${otpCode}
                            </p>
                        </div>
                        <p style="margin: 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px; line-height: 1.6; color: #8c867c;">
                            ${resolvedFooterNote}
                        </p>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 20px 40px 28px 40px; border-top: 1px solid #e8e4dc;">
                        <p style="margin: 0; font-size: 13px; font-style: italic; color: #636059;">
                            With unhurried regards,
                        </p>
                        <p style="margin: 4px 0 0 0; font-family: Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: #8e763b;">
                            ${signOffTeam}
                        </p>
                    </td>
                </tr>
            </table>
        </div>
    `;

    return { html, text };
}
