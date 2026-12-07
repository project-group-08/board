import { renderEmail } from "./email.js";

export function renderLoginEmail(link: URL) {
  return renderEmail(link, {
    subject: "Вход в Tabula",
    heading: "Вход в аккаунт",
    message: "Чтобы открыть свои доски, воспользуйтесь одноразовой ссылкой.",
    action: "Войти в Tabula",
    footer: "Если вы не запрашивали вход, просто пропустите это письмо.",
    text: `Перейдите по ссылке для входа: ${link.href}`,
  });
}
