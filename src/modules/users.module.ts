import { Module } from '@nestjs/common';
import { UsersService } from 'src/application/services/users.service';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { UsersRepository } from 'src/infrastructure/database/repositories/user.repository';
import { UsersController } from 'src/presentation/controllers/users.controller';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    PrismaService,
    {
      provide: 'IUserRepository',
      useClass: UsersRepository,
    },
  ],
})
export class UsersModule {}
