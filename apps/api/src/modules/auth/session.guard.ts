import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";

import { SessionService } from "./session.service.js";
import { ACCESS_COOKIE, readSessionCookie } from "./session-cookies.js";
import type { SessionRequest } from "./session-request.js";

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const accessToken = readSessionCookie(
      request.headers.cookie,
      ACCESS_COOKIE,
    );

    request.user = await this.sessions.requireUser(accessToken);
    return true;
  }
}
