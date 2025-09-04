
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehicleLocationController } from './vehicle.location.controller';
import { ResponseModule } from 'src/response/response.module';
import { AuthModule } from 'src/auth/auth.module';
import { JwtService } from '@nestjs/jwt';
import { FilterHelper } from 'src/helpers/filter.helper';
import { UtilHelper } from 'src/helpers/util.helper';
import { VehicleLocationService } from './vehicle.location.service';
import { PushService } from './push.service';
import { DeviceTokenModule } from 'src/tokensFcm/device.token.module';
import { PushController } from './push.controller';
import { UserModule } from 'src/user/user.module';

@Module({
  imports: [AuthModule, ResponseModule,DeviceTokenModule, UserModule],
  controllers: [VehicleLocationController,PushController],
  providers: [VehicleLocationService, JwtService, UtilHelper, FilterHelper, PushService],
})
export class VehicleLocationModule { }
