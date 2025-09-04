// push.controller.ts
import { Body, Controller, Post } from '@nestjs/common';
import { PushService } from './push.service';
@Controller('push')
export class PushController {
    constructor(private readonly push: PushService) { }

    @Post('test')
    async test(@Body() b: { token?: string; tokens?: string[] }) {


    }
}
