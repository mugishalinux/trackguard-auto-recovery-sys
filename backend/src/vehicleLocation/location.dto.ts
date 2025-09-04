import { IsNotEmpty, IsNumber, IsInt, IsISO8601, Min, Max } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class LocationDto {
  @IsInt()
  @IsNotEmpty()
  @ApiProperty({
    description: "Unique identifier for the vehicle",
    example: 123,
  })
  vehicleId: number;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({
    description: "Latitude coordinate",
    example: -1.94407,
  })
  latitude: number;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({
    description: "Longitude coordinate",
    example: 30.0619,
  })
  longitude: number;

  @IsNumber()
  @ApiProperty({
    description: "Speed in meters per second",
    example: 12.5,
    required: false,
  })
  speed?: number;

  @IsNumber()
  @Min(0)
  @Max(360)
  @ApiProperty({
    description: "Heading in degrees (0..360)",
    example: 180,
    required: false,
  })
  heading?: number;

  @IsNumber()
  @ApiProperty({
    description: "Accuracy of the location fix in meters",
    example: 5,
    required: false,
  })
  accuracy?: number;

  @IsISO8601()
  @IsNotEmpty()
  @ApiProperty({
    description: "Timestamp of the location data in ISO8601 format",
    example: "2025-08-30T14:23:00Z",
  })
  timestamp: string;
}
