// device-tokens.controller.ts
import { Body, Controller, Delete, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { DeviceTokensService } from './device.tokens.service';
import { RegisterTokenDto } from './register.token.dto';


@Controller('push')
@UseGuards(JwtAuthGuard)
export class DeviceTokensController {
  constructor(private readonly svc: DeviceTokensService) {}

  @Post('register-token')
  async register(@Req() req, @Body() dto: RegisterTokenDto) {
    const userId = req.user.id;
    await this.svc.upsert(userId, dto.token, dto.platform, dto.app);
    return { ok: true };
  }

  @Delete('unregister-token')
  async unregister(@Req() req, @Body('token') token: string) {
    await this.svc.removeToken(token);
    return { ok: true };
  }
}
