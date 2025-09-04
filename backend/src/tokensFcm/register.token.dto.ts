// register-token.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class RegisterTokenDto {
  @IsString()
  token: string;

  @IsOptional()
  @IsString()
  platform?: string;

  @IsOptional()
  @IsString()
  app?: string;
}
