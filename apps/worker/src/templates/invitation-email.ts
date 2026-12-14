import { renderEmail } from "./email.js";

export function renderInvitationEmail(
  target: "workspace" | "board",
  name: string,
  link: URL,
) {
  const destination = target === "workspace" ? "в пространство" : "на доску";
  const subject = `Приглашение ${destination} Tabula`;
  const message = `Вас пригласили ${destination} «${name}».`;
  return renderEmail(link, {
    subject,
    heading: subject,
    message,
    action: "Открыть приглашение",
    footer: "Если вы не ожидали приглашения, просто пропустите это письмо.",
    text: `${message}\n\nОткрыть приглашение: ${link.href}`,
  });
}
