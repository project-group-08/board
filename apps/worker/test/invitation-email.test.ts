import { expect, it } from "vitest";

import { renderInvitationEmail } from "../src/templates/invitation-email.js";

it.each([
  ["workspace", "в пространство"],
  ["board", "на доску"],
] as const)("формирует приглашение %s", (target, destination) => {
  const link = new URL("https://example.test/invite/demo");
  const mail = renderInvitationEmail(target, "План <2027>", link);
  expect(mail.subject).toContain(destination);
  expect(mail.html).toContain("План &lt;2027&gt;");
  expect(mail.html).toContain(`href="${link.href}"`);
  expect(mail.text).toContain(`${destination} «План <2027>»`);
  expect(mail.text).toContain(link.href);
});
