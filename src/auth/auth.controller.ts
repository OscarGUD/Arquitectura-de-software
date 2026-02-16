import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SingUpUserDto } from './dto/signup-user.dto';
import { SignInUser } from './dto/signin-user.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signUp')
  signUp(@Body() signUpUserDto: SingUpUserDto) {
    return this.authService.signUp(signUpUserDto);
  }

  @Post('signIn')
  signIn(@Body() signInUser: SignInUser) {
    return this.authService.signIn(signInUser);
  }

  @Post('signOut')
  signOut() {
    return this.authService.signOut();
  }
}
