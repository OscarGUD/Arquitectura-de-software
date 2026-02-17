import { Module } from '@nestjs/common';
import { AuthService } from 'src/application/services/auth.service';
import { LoansService } from 'src/application/services/loans.service';
import { PrismaService } from 'src/infrastructure/database/prisma/prisma.service';
import { AuthRepository } from 'src/infrastructure/database/repositories/auth.repository';
import { BooksRepository } from 'src/infrastructure/database/repositories/books.repository';
import { LoanRepository } from 'src/infrastructure/database/repositories/loan.repository';
import { UsersRepository } from 'src/infrastructure/database/repositories/user.repository';
import { LoansController } from 'src/presentation/controllers/loans.controller';

@Module({
  controllers: [LoansController],
  providers: [
    LoansService,
    PrismaService,
    AuthService,
    {
      provide: 'IBooksRepository',
      useClass: BooksRepository,
    },
    {
      provide: 'ILoanRepository',
      useClass: LoanRepository,
    },
    { provide: 'IUserRepository', useClass: UsersRepository },
    { provide: 'IAuthRepository', useClass: AuthRepository },
  ],
})
export class LoansModule {}
