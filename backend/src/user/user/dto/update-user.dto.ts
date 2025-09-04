import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  Matches,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
// import { Roles } from "../../models/roles";

export class UpdateUserDto {
  @IsNotEmpty()
  @ApiProperty({ description: "please enter first name" })
  firstName: string;
  @IsNotEmpty()
  @ApiProperty({ description: "please enter last name" })
  lastName: string;
  @IsNotEmpty()
  @Matches(/(07[8,2,3,9])[0-9]{7}/, {
    message:
      "Primary Phone Number must be Airtel or MTN number formatted like 07*********",
  })
  @ApiProperty({
    description: "primary phone required",
  })
  phoneNumber: string;
  @IsNotEmpty()
  @IsEmail()
  @ApiProperty({
    description: "email is required",
  })
  email: string;
  @IsNotEmpty()
  @IsIn(['ADMIN', 'RNP', 'RIB'], {
    message: 'Invalid role. Valid roles are ADMIN, RNP, or RIB.',
  })
  @ApiProperty({ description: "Role must be one of ADMIN, RNP, RIB" })
  role: string;

}
