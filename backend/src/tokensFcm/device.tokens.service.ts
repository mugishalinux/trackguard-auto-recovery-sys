// device-tokens.service.ts
import { Injectable } from '@nestjs/common';
import { DeviceToken } from './device.token.entity';

@Injectable()
export class DeviceTokensService {
  async upsert(userId: number, token: string, platform?: string, app?: string) {
    let row = await DeviceToken.findOne({ where: { token } });
    if (row) {
      row.user = { id: userId } as any;
      row.platform = platform ?? row.platform;
      row.app = app ?? row.app;
      return row.save();
    }
    row = DeviceToken.create({
      token,
      platform,
      app,
      user: { id: userId } as any,
    });
    return row.save();
  }

  async getTokensForUser(userId: number): Promise<string[]> {
    const rows = await DeviceToken.find({ where: { user: { id: userId } } });
    return rows.map(r => r.token);
  }

  async removeToken(token: string) {
    await DeviceToken.delete({ token });
  }
}
