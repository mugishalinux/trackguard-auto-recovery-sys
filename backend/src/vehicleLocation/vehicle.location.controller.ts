
import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Request,
    Post,
    Put,
    UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ApiBearerAuth, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Not } from "typeorm";
import { FilterHelper } from "src/helpers/filter.helper";
import { HasRoles } from "../auth/has-roles.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { VehicleLocationService } from "./vehicle.location.service";
import { LocationDto } from "./location.dto";
import { ParkingVehicleDto } from "./parking.dto";

@Controller("vehicle/location")
@ApiTags("vehicle/location")
export class VehicleLocationController {
    constructor(
        private vehicleService: VehicleLocationService,
        private filter: FilterHelper,
    ) { }

    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Put("/:vehicleId/:status")
    async changeVehicleStatus(@Param("vehicleId") vehicleId: string, @Param("status") status: string) {
        return this.vehicleService.changeVehicleStatus(vehicleId, status);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/retrive/:id")
    async getVehicleLocation(@Param("id") id: number) {
        return this.vehicleService.getVehicleLocation(id);
    }
    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Put("/location")
    async changeVehicleLocation(@Body() locationDto: LocationDto) {
        console.log(locationDto);
        return this.vehicleService.updateVehicleLocation(locationDto);
    }
    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Put("/parking")
    async parkingVehicle(@Body() parkingVehicleDto: ParkingVehicleDto) {
        console.log(parkingVehicleDto);
        return this.vehicleService.parkingVehicleAction(parkingVehicleDto);
    }
}
