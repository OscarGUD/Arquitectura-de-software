import { ILoanRepository } from 'src/domain/interfaces/repositories/loan.repository.interface';
import { PrismaService } from '../prisma/prisma.service';
import { LoanEntity } from 'src/domain/entities/loan.entity';
import { Loan, LoanStatus } from 'src/generated/prisma/client';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';
import { CreateloanDto } from 'src/shared/dto/loans/create-loan.dto';
import { UpdateloanDto } from 'src/shared/dto/loans/update-loan.dto';

export class LoanRepository implements ILoanRepository {
  constructor(private prisma: PrismaService) {}

  async findLoansByOverdue(status: LoanStatus, id: number): Promise<number> {
    const overdueLoans: number = await this.prisma.loan.count({
      where: { id, status },
    });
    return overdueLoans;
  }

  async findById(id: number): Promise<LoanEntity | null> {
    const prismaLoan: Loan | null = await this.prisma.loan.findUnique({
      where: { id },
    });

    return prismaLoan ? this.toDomain(prismaLoan) : null;
  }

  async createLoanAndUpdateBook(
    creatLoan: CreateloanDto,
    updateBookDto: UpdateBookDto,
  ): Promise<LoanEntity | null> {
    const prismaLoan = await this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.create({
        data: {
          bookId: creatLoan.bookId,
          userId: creatLoan.userId,
          dueDate: creatLoan.dueDate,
        },
      });
      await tx.book.update({
        where: { id: updateBookDto.bookId },
        data: { availableCopies: { decrement: 1 } },
      });
      return loan;
    });
    return prismaLoan ? this.toDomain(prismaLoan) : null;
  }

  async updateLoanAndUpdateBook(
    updateLoanDto: UpdateloanDto,
    updateBookDto: UpdateBookDto,
  ): Promise<LoanEntity | null> {
    const prismaLoan = await this.prisma.$transaction(async (tx) => {
      const loan = await tx.loan.update({
        where: { id: updateLoanDto.loanId },
        data: {
          returnDate: updateLoanDto.returnDate,
          status: updateLoanDto.status,
          fine: updateLoanDto.fine,
        },
      });
      await tx.book.update({
        where: { id: updateBookDto.bookId },
        data: { availableCopies: { increment: updateBookDto.availableCopies } },
      });
      return loan;
    });
    return prismaLoan ? this.toDomain(prismaLoan) : null;
  }

  private toDomain(prismaLoan: Loan): LoanEntity {
    return new LoanEntity({
      bookId: prismaLoan.bookId,
      dueDate: prismaLoan.dueDate,
      fine: prismaLoan.fine.toNumber(),
      id: prismaLoan.id,
      loanDate: prismaLoan.loanDate,
      returnDate: prismaLoan.returnDate,
      status: prismaLoan.status,
      userId: prismaLoan.userId,
    });
  }
}
