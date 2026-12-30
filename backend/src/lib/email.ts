
import "dotenv/config";

export type EmailParams = {
  templateId?: string;
  to_email: string;
  to_name?: string;
  subject: string;
  from_name?: string;
  from_email?: string;
  phone?: string;
  message: string;
  reset_url?: string;
};

export async function sendEmailJS(params: EmailParams) {
  const serviceId = process.env.EMAILJS_SERVICE_ID?.trim();
  const publicKey = process.env.EMAILJS_PUBLIC_KEY?.trim();
  const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();

  const templateId = (
    params.templateId || process.env.EMAILJS_TEMPLATE_ID
  )?.trim();

  if (!serviceId || !publicKey || !templateId) {
    throw new Error(
      "EmailJS configuration missing. Check your environment variables."
    );
  }

  const payload: Record<string, unknown> = {
    service_id: serviceId,
    template_id: templateId,
    user_id: publicKey,
    template_params: {
      to_email: params.to_email,
      to_name: params.to_name || "",
      subject: params.subject,
      from_name: params.from_name || "Vabna Bari",
      from_email: params.from_email || "",
      phone: params.phone || "",
      message: params.message,
      reset_url: params.reset_url || "",
    },
  };

  if (privateKey) {
    payload.accessToken = privateKey;
  }

  try {
    const response = await fetch(
      "https://api.emailjs.com/api/v1.0/email/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.text();
    if (!response.ok) {
      throw new Error(`EmailJS Error ${response.status}: ${result}`);
    }

    return {
      success: true,
      message: "Email sent successfully.",
    };
  } catch (error) {
    console.error("EmailJS sending failed:", error);
    throw error;
  }
}
