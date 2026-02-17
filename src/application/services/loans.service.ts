import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { LoanEntity } from 'src/domain/entities/loan.entity';
import { LoanStatus } from 'src/domain/enums/loan-status.enum';
import { type IBooksRepository } from 'src/domain/interfaces/repositories/books.repository.interface';
import { type ILoanRepository } from 'src/domain/interfaces/repositories/loan.repository.interface';

@Injectable()
export class LoansService {
  constructor(
    @Inject('IBooksRepository') private bookRepository: IBooksRepository,
    @Inject('ILoanRepository') private loansRepository: ILoanRepository,
  ) {}

  async borrowBook(
    userId: number,
    bookId: number,
  ): Promise<{ message: string; loan: LoanEntity | null }> {
    try {
      // 1. Verificar que el libro esté disponible
      const book = await this.bookRepository.findById(bookId);

      if (!book) {
        throw new BadRequestException('Book not found');
      }

      if (book.availableCopies < 1) {
        throw new BadRequestException('No copies available');
      }

      // 2. Verificar que el usuario no tenga préstamos vencidos
      const overdueLoans = await this.loansRepository.findLoansByOverdue(
        'OVERDUE',
        userId,
      );

      if (overdueLoans > 0) {
        throw new BadRequestException('The user has overdue loans');
      }

      // 3. Crear el préstamo y actualizar disponibilidad
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14); // 14 días

      const loan = await this.loansRepository.createLoanAndUpdateBook(
        { userId, bookId, dueDate },
        { bookId, availableCopies: 1 },
      );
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

  async returnBook(
    loanId: number,
  ): Promise<{ message: string; loan: LoanEntity | null }> {
    try {
      const loan = await this.loansRepository.findById(loanId);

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

      const loanReturned = await this.loansRepository.updateLoanAndUpdateBook(
        {
          fine,
          loanId,
          returnDate: now,
          status: LoanStatus.RETURNED,
        },
        { bookId: loan.bookId, availableCopies: 1 },
      );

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
