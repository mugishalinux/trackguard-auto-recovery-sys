import { Module } from '@nestjs/common';
import { Vehicle } from './vehicle.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehicleService } from './vehicle.service';
import { VehicleController } from './vehicle.controller';
import { ResponseModule } from 'src/response/response.module';
import { AuthModule } from 'src/auth/auth.module';
import { JwtService } from '@nestjs/jwt';
import { FilterHelper } from 'src/helpers/filter.helper';
import { UtilHelper } from 'src/helpers/util.helper';

@Module({
  imports: [AuthModule, ResponseModule],
  controllers: [VehicleController],
  providers: [VehicleService, JwtService,UtilHelper, FilterHelper],
})
export class VehicleModule { }
