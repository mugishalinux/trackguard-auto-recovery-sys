import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { HttpModule } from "@nestjs/axios";
import { AppService } from "./app.service";
import { AppController } from "./app.controller";
import { MulterModule } from "@nestjs/platform-express";
import { ConfigModule } from "@nestjs/config";
import { User } from "./user/user/entity/user.entity";
import { AuthService } from "./auth/auth.service";
import { AuthModule } from "./auth/auth.module";
import { JwtService } from "@nestjs/jwt";
import { UserModule } from "./user/user.module";
import { APP_GUARD } from "@nestjs/core";
import { RolesGuard } from "./auth/roles.guard";
import { FilterHelper } from "./helpers/filter.helper";
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from "@nestjs/bull";
import { ResponseModule } from "./response/response.module";
import { Vehicle } from "./vehicle/vehicle.entity";
import { VehicleModule } from "./vehicle/vehicle.module";
import { VehicleLocationModule } from "./vehicleLocation/vehicle.location.module";
import { VehicleLocation } from "./vehicleLocation/vehicle.location.entity";
import { Claim } from "./claims/claim.entity.dto";
import { ClaimModule } from "./claims/claim.module";
import { DeviceTokenModule } from "./tokensFcm/device.token.module";
import { DeviceToken } from "./tokensFcm/device.token.entity";
import { FirebaseAdminModule } from "./firebase.module";


@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot(),
    MulterModule.register({
      dest: "./imageFiles",
    }),
    TypeOrmModule.forRoot({
      type: "mysql",
      host: process.env.DATABASE_HOST,
      port: Number(process.env.DATABASE_PORT),
      username: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      database: process.env.DATABASE_DB,
      entities: [User, Vehicle, VehicleLocation, Claim,DeviceToken],
      logging: false,
      synchronize: true,
      // logging:true
    }),
    HttpModule,
    AuthModule,
    UserModule,
    ResponseModule,
    VehicleModule,
    VehicleLocationModule, 
    FirebaseAdminModule,
    ClaimModule,
    DeviceTokenModule
  ],
  controllers: [AppController],
  providers: [AppService, AuthService, JwtService, FilterHelper],
})
export class AppModule { }
