import { Router, type IRouter } from "express";
import { ReplitConnectors } from "@replit/connectors-sdk";
import {
  SubmitContactMessageBody,
  SubmitContactMessageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const connectors = new ReplitConnectors();
const recipient = "william1.parsons@outlook.com";

router.post("/contact", async (req, res): Promise<void> => {
  const parsed = SubmitContactMessageBody.safeParse(req.body);

  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid contact form submission");
    res
      .status(400)
      .json({ error: "Please check the contact form and try again." });
    return;
  }

  const { name, email, studentDetails, language } = parsed.data;
  const subject =
    language === "zh"
      ? `网站咨询：${name}`
      : `Tutoring enquiry from ${name}`;
  const intro =
    language === "zh"
      ? "这是一条来自 William Parsons 个人辅导页面的联系信息。"
      : "This is a contact form message from the William Parsons tutoring page.";

  const message = [
    intro,
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    "",
    "Student details:",
    studentDetails,
  ].join("\n");

  try {
    const response = await connectors.proxy("resend", "/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "William Parsons Tutoring <onboarding@resend.dev>",
        to: [recipient],
        reply_to: email,
        subject,
        text: message,
      }),
    });

    if (!response.ok) {
      req.log.error({ status: response.status }, "Resend rejected contact form submission");
      res
        .status(502)
        .json({ error: "The message could not be sent. Please email William directly instead." });
      return;
    }

    res.json(
      SubmitContactMessageResponse.parse({
        sent: true,
        message: "Your message has been sent.",
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Contact form email delivery failed");
    res
      .status(502)
      .json({ error: "The message could not be sent. Please email William directly instead." });
  }
});

export default router;