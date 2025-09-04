import { IsEmail, IsIn, IsNotEmpty, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ClaimFeedBackDto {
    @IsNotEmpty()
    @ApiProperty({ description: "please enter claim id" })
    claimId: number;

    @IsNotEmpty()
    @ApiProperty({ description: "please enter user id" })
    userId: number;

    @IsNotEmpty()
    @ApiProperty({ description: "please enter feedback" })
    feedback: string;
}