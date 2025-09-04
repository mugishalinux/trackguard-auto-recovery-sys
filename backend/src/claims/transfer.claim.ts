import { IsEmail, IsIn, IsNotEmpty, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
 
export class ClaimTransferDto {
    @IsNotEmpty()
    @ApiProperty({ description: "please enter claim id" })
    id: number;

    @IsNotEmpty()
    @ApiProperty({ description: "please enter user id" })
    userId: number;
}