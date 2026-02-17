import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth.module';
import { BooksModule } from './modules/books.module';
import { LoansModule } from './modules/loans.module';
import { UsersModule } from './modules/users.module';

@Module({
  imports: [
    AuthModule,
    BooksModule,
    LoansModule,
    UsersModule,
    ConfigModule.forRoot({
      envFilePath: '.env',
    }),
  ],
})
export class AppModule {}
