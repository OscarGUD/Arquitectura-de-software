import { IsString, IsEmail, MinLength } from 'class-validator';

export class SingUpUserDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @MinLength(8)
  @IsString()
  password: string;
}
