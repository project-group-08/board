export function renderLoginEmail(link: URL) {
  const href = link.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const subject = "Вход в Tabula";
  return {
    subject,
    text: `Перейдите по ссылке для входа: ${link.href}`,
    html: `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;background:#fafafa;color:#18181b;font-family:'Geist Variable',Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e4e4e7;border-radius:20px;text-align:left">
      <tr><td style="padding:32px">
        <p style="margin:0 0 24px;color:#2563eb;font-size:18px;font-weight:bold">Tabula</p>
        <h1 style="margin:0 0 12px;font-size:24px;line-height:32px">Вход в аккаунт</h1>
        <p style="margin:0 0 24px;font-size:15px;line-height:24px">Чтобы открыть свои доски, воспользуйтесь одноразовой ссылкой.</p>
        <a href="${href}" style="display:inline-block;background:#18181b;border:12px solid #18181b;border-radius:8px;padding:0 8px;color:#fafafa;font-size:16px;font-weight:bold;text-decoration:none">Войти в Tabula</a>
        <p style="margin:24px 0 4px;font-size:14px;line-height:20px">Если кнопка не открывается, скопируйте ссылку в браузер.</p>
        <a href="${href}" style="color:#2563eb;font-size:13px;line-height:20px;word-break:break-all">${href}</a>
        <p style="margin:24px 0 0;border-top:1px solid #e4e4e7;padding-top:16px;color:#71717a;font-size:13px;line-height:20px">Если вы не запрашивали вход, просто пропустите это письмо.</p>
      </td></tr>
    </table>
  </td></tr></table>
</body>
</html>`,
  };
}
