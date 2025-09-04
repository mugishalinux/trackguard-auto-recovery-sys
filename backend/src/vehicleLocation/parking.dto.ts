import { IsNotEmpty, IsNumber, IsInt, IsISO8601, Min, Max } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ParkingVehicleDto {
    @IsInt()
    @IsNotEmpty()
    @ApiProperty({
        description: "Unique identifier for the vehicle",
        example: 123,
    })
    vehicleId: number;

    @IsNumber()
    @IsNotEmpty()

    latitude: number;

    @IsNumber() 
    @IsNotEmpty()
 
    longitude: number;
}
