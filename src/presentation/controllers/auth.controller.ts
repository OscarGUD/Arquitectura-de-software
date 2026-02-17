import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from 'src/application/services/auth.service';
import { SignInUser } from 'src/shared/dto/auth/signin-user.dto';
import { SingUpUserDto } from 'src/shared/dto/auth/signup-user.dto';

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
