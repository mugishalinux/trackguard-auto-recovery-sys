import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { Vehicle } from './vehicle.entity';
import { CreateVehicleDto } from './create.vehicle';
import { User } from 'src/user/user/entity/user.entity';
import { Not } from 'typeorm';
import { ResponseService } from 'src/response/response.service';
import { FilterHelper } from 'src/helpers/filter.helper';
import { UtilHelper } from 'src/helpers/util.helper';
import { VehicleLocation } from 'src/vehicleLocation/vehicle.location.entity';

@Injectable()
export class VehicleService {
    constructor(private response: ResponseService, private helper: UtilHelper,) { }
    async createVehicle(createVehicleDto: CreateVehicleDto) {
        const user = await User.findOne({ where: { id: createVehicleDto.userId } });
        if (!user)
            throw new BadRequestException(`User with id : ${createVehicleDto.userId} not found`);
        const isPlateNumberExist = await Vehicle.findOne({ where: { plateNumber: createVehicleDto.plateNumber } });
        if (isPlateNumberExist)
            throw new BadRequestException(`Vehicle with plate number : ${createVehicleDto.plateNumber}  already exist`);
        const vehicle = new Vehicle();
        vehicle.year = createVehicleDto.year;
        vehicle.plateNumber = createVehicleDto.plateNumber; 
        vehicle.user = user;
        vehicle.model = createVehicleDto.model;
        vehicle.imagePath = "https://di-enrollment-api.s3.amazonaws.com/toyota/models/2022/corolla/trims/SE.jpg";
        vehicle.status = 1
        try {
            const data = await vehicle.save();
            const obj = new VehicleLocation();
            obj.carPosition = "moving";
            obj.vehicle = vehicle;
            await obj.save();
            return this.response.postResponse(data.id);
        } catch (error) {
            throw new BadGatewayException(`saving a vehicle failed : ${error}`);
        }
    }

    async getAllVehicles(id: number) {
        const user = await User.findOne({ where: { id } });
        if (!user)
            throw new BadRequestException(`User with id : ${id} not found`);
        return Vehicle.find({
            where: { status: Not(8), user: { id: user.id } },
        });
    }
    async updateVehicle(id: number, userData: CreateVehicleDto) {
        //check if a vehicle exist
        const vehicle = await Vehicle.findOne({
            where: { status: Not(8), id },
        });
        if (!vehicle) throw new BadRequestException(`Vehicle with ID ${id} not found`);
        const user = await User.findOne({ where: { id: userData.userId } });
        if (!user)
            throw new BadRequestException(`User with id : ${userData.userId} not found`);
        vehicle.year = userData.year;
        vehicle.plateNumber = userData.plateNumber;
        vehicle.user = user;
        vehicle.model = userData.model;
        vehicle.imagePath = userData.imagePath;
        try {
            await Vehicle.update(id, vehicle);
            return this.response.updateResponse(id);
        } catch (error) {
            throw new BadGatewayException(`updating a vehicle failed : ${error}`);
        }
    }

    async getSingleVehicle(id: number): Promise<Vehicle> {
        //check if a vehicle exist
        const vehicle = await Vehicle.findOne({
            where: { status: Not(8), id: id },
            relations: ["user"],
        });
        if (!vehicle) throw new BadRequestException(`Vehicle with ID ${id} not found`);
        return vehicle;
    }

    async deleteVehicle(id: number) {
        //check if a vehicle exist
        const vehicle = await Vehicle.findOne({
            where: { status: Not(8), id: id },
        });
        if (!vehicle) throw new BadRequestException(`Vehicle with ID ${id} not found`);
        try {
            vehicle.status = 8;
            await Vehicle.update(vehicle.id, vehicle);
            return this.response.deleteResponse(vehicle.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }
    async getAllVehiclesForUser(id: number) {
        const user = await User.findOne({ where: { id } });

        if (!user)
            throw new BadRequestException(`User with id : ${id} not found`);

        try {

            const vehicles = await Vehicle.findBy({ user: { id } })
            // const vehicle = await Vehicle.find({where : { user : {id}}})
            // console.log("vehicles : ", vehicles);
            return vehicles;
        } catch (e) {
            throw new BadRequestException("Error happened : ", e);
        }
    }
}
