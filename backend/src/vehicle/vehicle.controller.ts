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
import { VehicleService } from "./vehicle.service";
import { FilterHelper } from "src/helpers/filter.helper";
import { CreateVehicleDto } from "./create.vehicle";
import { HasRoles } from "../auth/has-roles.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("vehicle")
@ApiTags("vehicle")
export class VehicleController {
    constructor(
        private vehicleService: VehicleService,
        private filter: FilterHelper,
    ) { }
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Post("createVehicle")
    @ApiBearerAuth()
    async createVehicle(@Body() createVehicleDto: CreateVehicleDto) {
        return this.vehicleService.createVehicle(createVehicleDto);
    }
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Put("updateVehicleInfo/:id")
    @ApiBearerAuth()
    async updateVehicleInfo(
        @Param("id") id: number,
        @Body() createVehicleDto: CreateVehicleDto,
    ) {
        return this.vehicleService.updateVehicle(id, createVehicleDto);
    }
    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Get("/getAllVhehicle/:id")
    async getAllVehicles(@Param("id") id: number) {
        return this.vehicleService.getAllVehicles(id);
    }

    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Delete(":id")
    async deleteUser(@Param("id") id: number) {
        return this.vehicleService.deleteVehicle(id);
    }
    @ApiBearerAuth()
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Get("/per/user/:id")
    async getVehiclesPerUser(@Param("id") id: number) {
        return this.vehicleService.getAllVehiclesForUser(id);
    }
}
