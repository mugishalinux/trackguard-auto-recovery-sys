import { IsEmail, IsIn, IsNotEmpty, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
 
export class ClaimCloseDto {
    @IsNotEmpty()
    @ApiProperty({ description: "please enter claim id" })
    id: number;

    @IsNotEmpty()
    @ApiProperty({ description: "please enter user id" })
    userId: number;
}