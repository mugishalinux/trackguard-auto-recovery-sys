import { IsNotEmpty, IsNumber, IsInt, IsISO8601, Min, Max } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RelocateUserDto {
    @IsInt()
    @IsNotEmpty()
    @ApiProperty({
        description: "Unique identifier for the vehicle",
        example: 123,
    })
    userId: number;

    @IsNumber()
    @IsNotEmpty()
    @ApiProperty({
        description: "Latitude required",
        example: 123,
    })
    latitude: number;

    @IsNumber()
    @IsNotEmpty()
    @ApiProperty({
        description: "Longitude required",
        example: 123,
    })
    longitude: number;
}
