import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from 'src/application/services/auth.service';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { AuthRepository } from 'src/infrastructure/database/repositories/auth.repository';
import { UsersRepository } from 'src/infrastructure/database/repositories/user.repository';
import { AuthController } from 'src/presentation/controllers/auth.controller';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '30d' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PrismaService,
    {
      provide: 'IAuthRepository',
      useClass: AuthRepository,
    },
    {
      provide: 'IUserRepository',
      useClass: UsersRepository,
    },
  ],
})
export class AuthModule {}
