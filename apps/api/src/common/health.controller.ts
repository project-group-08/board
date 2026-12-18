import { Controller, Get, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiNoContentResponse, ApiOperation } from "@nestjs/swagger";

@Controller("health")
export class HealthController {
  @Get()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Проверить доступность API" })
  @ApiNoContentResponse({ description: "API доступен" })
  check(): void {}
}
