import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { BooksModule } from './books/books.module';
import { LoansModule } from './loans/loans.module';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    AuthModule,
    BooksModule,
    LoansModule,
    UsersModule,
    ConfigModule.forRoot({
      envFilePath: '.env',
    }),
    PrismaModule,
  ],
})
export class AppModule {}
