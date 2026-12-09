import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

const escapeHtml = (value) =>
    value.replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };
        return entities[character];
    });

export function GET({ redirect }) {
    return redirect("/#contact", 302);
}

export async function POST({ request, redirect }) {
    let formData;
    try {
        formData = await request.formData();
    } catch (error) {
        console.error("Could not read the contact form submission.", error);
        return redirect("/error", 303);
    }

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        email.length > 254 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    const resend = new Resend(RESEND_API_KEY);
    let result;
    const formattedMessage = escapeHtml(message).replace(/\r\n|\r|\n/g, "<br>");
    const emailHtml = `
        <div style="margin:0;background:#faf5ff;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#111827;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                <tr>
                    <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:520px;border:1px solid #ede9fe;border-radius:22px;background:#ffffff;border-collapse:separate;">
                            <tr>
                                <td align="center" style="padding:34px 30px 12px;">
                                    <div style="width:64px;height:64px;border-radius:50%;background:#f3e8ff;color:#7e22ce;font-size:34px;line-height:64px;text-align:center;">&#10003;</div>
                                    <p style="margin:28px 0 12px;color:#7e22ce;font-size:13px;font-weight:bold;letter-spacing:3px;">MESSAGE RECEIVED</p>
                                    <h1 style="margin:0;color:#111827;font-size:30px;line-height:1.2;">Thanks for reaching out!</h1>
                                    <p style="margin:18px 0 8px;color:#4b5563;font-size:15px;line-height:1.7;">A new message has arrived through your portfolio contact form.</p>
                                </td>
                            </tr>
                            <tr>
                                <td style="padding:14px 28px 0;">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#faf5ff;border-radius:14px;">
                                        <tr>
                                            <td style="padding:16px 18px 6px;color:#6b21a8;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">From</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:0 18px 14px;color:#111827;font-size:15px;font-weight:bold;">${escapeHtml(name)}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:0 18px 6px;color:#6b21a8;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">Email</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:0 18px 14px;font-size:15px;"><a href="mailto:${encodeURIComponent(email)}" style="color:#6d28d9;text-decoration:underline;">${escapeHtml(email)}</a></td>
                                        </tr>
                                        <tr>
                                            <td style="padding:0 18px 6px;color:#6b21a8;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">Message</td>
                                        </tr>
                                        <tr>
                                            <td style="padding:0 18px 18px;color:#374151;font-size:15px;line-height:1.7;word-break:break-word;">${formattedMessage}</td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            <tr>
                                <td align="center" style="padding:22px 28px 30px;color:#6b7280;font-size:13px;line-height:1.6;">
                                    Reply to this email to get back in touch.
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </div>
    `;
    try {
        result = await resend.emails.send({
            from: "Website Contact <onboarding@resend.dev>",
            to: CONTACT_TO_EMAIL,
            replyTo: email,
            subject: "New website contact message",
            text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
            html: emailHtml,
        });
    } catch (error) {
        console.error("Could not send the contact message.", error);
        return redirect("/error", 303);
    }

    if (result.error) {
        console.error("Contact email service returned an error.", result.error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}
