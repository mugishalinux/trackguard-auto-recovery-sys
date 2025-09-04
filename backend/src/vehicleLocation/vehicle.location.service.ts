import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { User } from 'src/user/user/entity/user.entity';
import { Not } from 'typeorm';
import { ResponseService } from 'src/response/response.service';
import { FilterHelper } from 'src/helpers/filter.helper';
import { UtilHelper } from 'src/helpers/util.helper';
import { Vehicle } from 'src/vehicle/vehicle.entity';
import { VehicleLocation } from './vehicle.location.entity';
import { timeStamp } from 'console';
import { LocationDto } from './location.dto';
import { ParkingVehicleDto } from './parking.dto';
import { PushService } from './push.service';
import { DeviceTokensService } from 'src/tokensFcm/device.tokens.service';

@Injectable()
export class VehicleLocationService {
    constructor(private response: ResponseService, private helper: UtilHelper, private pushService: PushService, private readonly deviceTokens: DeviceTokensService,) { }
    private toRad = (d: number) => (d * Math.PI) / 180;
    /** Haversine distance in meters */
    private distanceMeters(
        lat1: number,
        lon1: number,
        lat2: number,
        lon2: number,
    ): number {
        const R = 6371000; // mean Earth radius in meters
        const dLat = this.toRad(lat2 - lat1);
        const dLon = this.toRad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRad(lat1)) *
            Math.cos(this.toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
    private async getOwnerUserId(vehicleId: number): Promise<number | null> {
        const v = await Vehicle.findOne({ where: { id: vehicleId }, relations: ['user'] } as any);
        return (v as any)?.user?.id ?? (v as any)?.created_by ?? null;
    }
    async createVehicleLocation(createVehicleLocatiomDto: any) {
        const vehicle = await Vehicle.findOne({ where: { id: createVehicleLocatiomDto.vehicleId } });
        if (!vehicle)
            throw new BadRequestException(`Vehicle with id : ${createVehicleLocatiomDto.vehicleId} not found`);

        const vehicleLocation = new VehicleLocation();
        vehicleLocation.longitude = createVehicleLocatiomDto.longitude;
        vehicleLocation.latitude = createVehicleLocatiomDto.latitude;
        vehicleLocation.vehicle = vehicle;
        vehicleLocation.carPosition = "moving";
        try {
            const data = await vehicleLocation.save();
            return this.response.postResponse(data.id);
        } catch (error) {
            throw new BadGatewayException(`saving a vehicle location failed : ${error}`);
        }
    }
    async changeVehicleStatus(vehicleId: any, status: string) {
        const vehicleLocation = await VehicleLocation.findOne({ where: { vehicle: { id: vehicleId } } });
        if (!vehicleLocation)
            throw new BadRequestException(`Vehicle with id : ${vehicleId} not found`);
        vehicleLocation.carPosition = status;
        try {
            const data = await VehicleLocation.update(vehicleLocation.id, vehicleLocation);
            return this.response.postResponse(vehicleLocation.id);
        } catch (error) {
            throw new BadGatewayException(`saving a vehicle location failed : ${error}`);
        }
    }
    async parkingVehicleAction(parkingDto: ParkingVehicleDto) {
        const vehicleLocation = await VehicleLocation.findOne({ where: { vehicle: { id: parkingDto.vehicleId } } });
        try {
            vehicleLocation.carPosition = "parking";
            vehicleLocation.latitude = parkingDto.latitude;
            vehicleLocation.longitude = parkingDto.longitude;
            const data = await VehicleLocation.update(vehicleLocation.id, vehicleLocation);
            return this.response.postResponse(vehicleLocation.id);
        } catch (error) {
            throw new BadGatewayException(`saving a vehicle location failed : ${error}`);
        }
    }
    async getVehicleLocation(id: number) {
        try {
            const vehicleLocation = await VehicleLocation.findOne({ where: { vehicle: { id } } });
            if (vehicleLocation == null) {
                return "no data";
            } else {
                return vehicleLocation.carLocation;
            }

        } catch (e) {
            throw new BadGatewayException(` failed : ${e}`);
        }


    }
    // async updateVehicleLocation(locationDto: LocationDto) {
    //     const vehicleId = locationDto.vehicleId;
    //     const latitude = locationDto.latitude;
    //     const longitude = locationDto.longitude;
    //     const vehicleLocation = await VehicleLocation.findOne({ where: { vehicle: { id: vehicleId } } });
    //     if (vehicleLocation.carPosition == "parking") {
    //         if (vehicleLocation.latitude != null && vehicleLocation.longitude != null) {
    //             if ((vehicleLocation.latitude.toString == locationDto.latitude.toString) && (vehicleLocation.longitude.toString == locationDto.longitude.toString)) {
    //                 console.log(" existing : ", vehicleLocation.latitude, " input : ", locationDto.latitude)
    //                 console.log(" existing : ", vehicleLocation.longitude, " input : ", locationDto.longitude)

    //                 console.log("now it's okay....");

    //             } else {
    //                 console.log(" existing : ", vehicleLocation.latitude, " input : ", locationDto.latitude)
    //                 console.log(" existing : ", vehicleLocation.longitude, " input : ", locationDto.longitude)
    //                 console.log("need to alert....");
    //                 return;
    //             }
    //         }

    //     }

    //     if (!vehicleLocation)
    //         throw new BadRequestException(`Vehicle with id : ${vehicleId} not found`);
    //     const location = locationDto;

    //     vehicleLocation.carLocation = JSON.stringify(location);
    //     try {
    //         const data = await VehicleLocation.update(vehicleLocation.id, vehicleLocation);
    //         return this.response.postResponse(vehicleLocation.id);
    //     } catch (error) {
    //         throw new BadGatewayException(`saving a vehicle location failed : ${error}`);
    //     }
    //  }

    // --- main logic ----------------------------------------------
    async updateVehicleLocation(locationDto: LocationDto) {
        const { vehicleId, latitude, longitude } = locationDto;

        // basic input guard (numbers only)
        if (
            vehicleId == null ||
            latitude == null ||
            longitude == null ||
            Number.isNaN(Number(latitude)) ||
            Number.isNaN(Number(longitude))
        ) {
            throw new BadRequestException('Invalid vehicleId/latitude/longitude');
        }

        // find location row for this vehicle
        const vehicleLocation = await VehicleLocation.findOne({
            where: { vehicle: { id: vehicleId } },
            relations: ["vehicle"]
        });

        if (!vehicleLocation) {
            throw new BadRequestException(`Vehicle with id ${vehicleId} not found`);
        }

        // If the vehicle is marked as 'parking', check displacement vs parked point
        if (
            vehicleLocation.carPosition === 'parking' &&
            typeof vehicleLocation.latitude === 'number' &&
            typeof vehicleLocation.longitude === 'number'
        ) {
            const dist = this.distanceMeters(
                vehicleLocation.latitude,
                vehicleLocation.longitude,
                Number(latitude),
                Number(longitude),
            );
            console.log("distance : --------", dist);
            // threshold = 8 meters
            if (dist > 12) {
                // <-- plug your alerting here (emit event, create claim, push, etc.)
                console.warn(
                    `[ALERT] Vehicle ${vehicleId} moved ${dist.toFixed(
                        1,
                    )} m from its parked location`,
                );

                const vehicle = vehicleLocation.vehicle;
                const data = await Vehicle.findOne({
                    where: { id: vehicle.id },
                    relations: ["user"]
                });
                const user = data.user;
                user.isCarMoved = true;
                await User.update(user.id, user);
                vehicleLocation.carPosition = "moving";
                await VehicleLocation.update(vehicleLocation.id, vehicleLocation);

            } else {
                console.warn(
                    `[INFO] Vehiclem its parked no movement`,
                );
            }
        }

        // Otherwise: persist live payload as JSON in carLocation (your current approach)
        try {
            vehicleLocation.carLocation = JSON.stringify(locationDto);
            await VehicleLocation.update(vehicleLocation.id, {
                carLocation: vehicleLocation.carLocation,
            });

            // keep your existing response wrapper if needed
            return { moved: false, id: vehicleLocation.id };
            // or: return this.response.postResponse(vehicleLocation.id);
        } catch (error) {
            throw new BadGatewayException(
                `saving a vehicle location failed : ${error}`,
            );
        }
    }
}
