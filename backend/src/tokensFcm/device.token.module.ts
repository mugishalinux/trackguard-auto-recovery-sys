import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ResponseModule } from 'src/response/response.module';
import { AuthModule } from 'src/auth/auth.module';
import { JwtService } from '@nestjs/jwt';
import { FilterHelper } from 'src/helpers/filter.helper';
import { UtilHelper } from 'src/helpers/util.helper';
import { DeviceTokensController } from './device.tokens.controller';
import { DeviceTokensService } from './device.tokens.service';

@Module({
  imports: [AuthModule, ResponseModule],
  controllers: [DeviceTokensController],
  providers: [DeviceTokensService, JwtService,UtilHelper, FilterHelper],
  exports: [DeviceTokensService]
})
export class DeviceTokenModule { }
