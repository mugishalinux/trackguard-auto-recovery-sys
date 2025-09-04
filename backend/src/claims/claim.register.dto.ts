import { IsEmail, IsIn, IsNotEmpty, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
 
export class ClaimRegistrationDto {
    @IsNotEmpty()
    @ApiProperty({ description: "please enter user id" })
    userId: number;

    @IsNotEmpty()
    @ApiProperty({ description: "please enter vehicle id" })
    vehicleId: number;
}
