import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsInt, IsString, Min, Max, Length } from 'class-validator';

export class CreateVehicleDto {
    @IsNotEmpty()
    @IsString()
    @Length(1, 255)
    @ApiProperty({
        description: "model is required",
      })
    model: string;

    @IsNotEmpty()
    @IsString()
    @Length(1, 255)
    @ApiProperty({
        description: "plate number is required",
      })
    plateNumber: string;

    @IsInt()
    @Min(1900)
    @Max(new Date().getFullYear())
    @ApiProperty({
        description: "manufacture year is required",
      })
    year: number;

    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: "image of vehicle is required",
      })
    imagePath: string;

    @IsInt()
    @ApiProperty({
        description: "owner user id is required",
      })
    userId: number;
}
