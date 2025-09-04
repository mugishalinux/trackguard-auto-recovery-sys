import { forwardRef, Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { JwtService } from "@nestjs/jwt";
import { ResponseModule } from "../response/response.module";

import { FilterHelper } from "../helpers/filter.helper";
import { UtilHelper } from "src/helpers/util.helper";
import { ClaimService } from "./claim.service";
import { AdminSeeder } from "src/user/user/admin.seeder";
import { UserService } from "src/user/user/user.service";
import { ClaimController } from "./claim.controller";
import { VehicleLocationModule } from "src/vehicleLocation/vehicle.location.module";
import { ClaimJobService } from "./claim.assign.service";

@Module({
  imports: [forwardRef(() => AuthModule), ResponseModule, VehicleLocationModule],
  controllers: [ClaimController],
  providers: [ClaimService, JwtService, AdminSeeder, UtilHelper, FilterHelper, ClaimJobService],
  exports: [],
})
export class ClaimModule { }
