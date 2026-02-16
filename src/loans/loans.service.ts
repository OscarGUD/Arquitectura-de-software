import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LoansService {
  constructor(private prisma: PrismaService) {}

  async borrowBook(
    userId: number,
    bookId: number,
  ): Promise<{ message: string; loan: object }> {
    try {
      // 1. Verificar que el libro esté disponible
      const book = await this.prisma.book.findUnique({
        where: { id: bookId },
      });

      if (!book) {
        throw new BadRequestException('Book not found');
      }

      if (book.availableCopies < 1) {
        throw new BadRequestException('No copies available');
      }

      // 2. Verificar que el usuario no tenga préstamos vencidos
      const overdueLoans = await this.prisma.loan.count({
        where: {
          userId,
          status: 'OVERDUE',
        },
      });

      if (overdueLoans > 0) {
        throw new BadRequestException('The user has overdue loans');
      }

      // 3. Crear el préstamo y actualizar disponibilidad
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14); // 14 días

      const loan = this.prisma.$transaction([
        this.prisma.loan.create({
          data: {
            userId,
            bookId,
            dueDate,
            status: 'ACTIVE',
          },
        }),
        this.prisma.book.update({
          where: { id: bookId },
          data: {
            availableCopies: { decrement: 1 },
          },
        }),
      ]);

      return { message: 'loan created sucesfull', loan };
    } catch (error) {
      console.error('Error to try borrowBook', error);
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while borrowBook',
      );
    }
  }

  async returnBook(loanId: number): Promise<{ message: string; loan: object }> {
    try {
      const loan = await this.prisma.loan.findUnique({
        where: { id: loanId },
      });

      if (!loan) {
        throw new BadRequestException('Loan not found');
      }

      // Calcular multa si está vencido
      const now = new Date();
      let fine = 0;

      if (now > loan.dueDate) {
        const daysLate = Math.floor(
          (now.getTime() - loan.dueDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        fine = daysLate * 5; // $5 por día
      }

      const loanReturned = this.prisma.$transaction([
        this.prisma.loan.update({
          where: { id: loanId },
          data: {
            returnDate: now,
            status: 'RETURNED',
            fine,
          },
        }),
        this.prisma.book.update({
          where: { id: loan.bookId },
          data: {
            availableCopies: { increment: 1 },
          },
        }),
      ]);

      return { message: 'book received correctly', loan: loanReturned };
    } catch (error) {
      console.error('Error to try returnBook', error);
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while returnBook',
      );
    }
  }
}
