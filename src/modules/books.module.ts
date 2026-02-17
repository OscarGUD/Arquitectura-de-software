import { Module } from '@nestjs/common';
import { AuthService } from 'src/application/services/auth.service';
import { BooksService } from 'src/application/services/books.service';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { AuthRepository } from 'src/infrastructure/database/repositories/auth.repository';
import { BooksRepository } from 'src/infrastructure/database/repositories/books.repository';
import { UsersRepository } from 'src/infrastructure/database/repositories/user.repository';
import { BooksController } from 'src/presentation/controllers/books.controller';

@Module({
  controllers: [BooksController],
  providers: [
    BooksService,
    PrismaService,
    AuthService,
    {
      provide: 'IBooksRepository',
      useClass: BooksRepository,
    },
    { provide: 'IUserRepository', useClass: UsersRepository },
    { provide: 'IAuthRepository', useClass: AuthRepository },
  ],
})
export class BooksModule {}
