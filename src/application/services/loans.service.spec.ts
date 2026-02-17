// src/application/services/loans.service.spec.ts
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { LoansService } from './loans.service';
import { IBooksRepository } from 'src/domain/interfaces/repositories/books.repository.interface';
import { ILoanRepository } from 'src/domain/interfaces/repositories/loan.repository.interface';
import { LoanEntity } from 'src/domain/entities/loan.entity';
import { BookEntity } from 'src/domain/entities/book.entity';
import { LoanStatus } from 'src/domain/enums/loan-status.enum';

type MockedService<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.MockedFunction<T[K]>
    : T[K];
};

describe('LoansService', () => {
  let loansService: LoansService;
  let booksRepository: MockedService<IBooksRepository>;
  let loansRepository: MockedService<ILoanRepository>;

  // ─────────────────────────────────────────
  // Datos de prueba reutilizables
  // ─────────────────────────────────────────
  const mockBook = new BookEntity({
    id: 1,
    title: 'Clean Code',
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 3,
    totalCopies: 5,
    createdAt: new Date(),
  });

  const mockBookNoAvailable = new BookEntity({
    id: 1,
    title: 'Clean Code',
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 0, // ✅ Sin copias disponibles
    totalCopies: 5,
    createdAt: new Date(),
  });

  const mockActiveLoan = new LoanEntity({
    id: 1,
    userId: 1,
    bookId: 1,
    loanDate: new Date(),
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 días en el futuro
    returnDate: null,
    status: LoanStatus.ACTIVE,
    fine: 0,
  });

  beforeEach(() => {
    booksRepository = {
      findById: jest.fn(),
      findAll: jest.fn(),
      findByIsbn: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      // agrega los demás métodos de tu IBooksRepository
    };

    loansRepository = {
      findById: jest.fn(),
      findLoansByOverdue: jest.fn(),
      createLoanAndUpdateBook: jest.fn(),
      updateLoanAndUpdateBook: jest.fn(),
      // agrega los demás métodos de tu ILoanRepository
    };

    loansService = new LoansService(
      booksRepository as unknown as IBooksRepository,
      loansRepository as unknown as ILoanRepository,
    );
  });

  // ═══════════════════════════════════════════
  // BORROW BOOK
  // ═══════════════════════════════════════════
  describe('borrowBook', () => {
    it('should create loan successfully', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(mockBook);
      loansRepository.findLoansByOverdue.mockResolvedValue(0); // Sin préstamos vencidos
      loansRepository.createLoanAndUpdateBook.mockResolvedValue(mockActiveLoan);

      // Act
      const result = await loansService.borrowBook(1, 1);
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14); // 14 días

      // Assert
      expect(result.message).toBe('loan created sucesfull');
      expect(result.loan).toEqual(mockActiveLoan);

      // ✅ Verifica que buscó el libro
      expect(booksRepository.findById).toHaveBeenCalledWith(1);

      // ✅ Verifica que buscó préstamos vencidos del usuario
      expect(loansRepository.findLoansByOverdue).toHaveBeenCalledWith(
        'OVERDUE',
        1,
      );

      // ✅ Verifica que creó el préstamo con dueDate 14 días en el futuro
      expect(loansRepository.createLoanAndUpdateBook).toHaveBeenCalledWith(
        {
          userId: 1,
          bookId: 1,
          dueDate: dueDate,
        },
        { bookId: 1, availableCopies: 1 },
      );
    });

    it('should set dueDate 14 days from now', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(mockBook);
      loansRepository.findLoansByOverdue.mockResolvedValue(0);
      loansRepository.createLoanAndUpdateBook.mockResolvedValue(mockActiveLoan);

      // Act
      await loansService.borrowBook(1, 1);

      // Assert - Verificar que la dueDate es 14 días en el futuro
      const callArgs = loansRepository.createLoanAndUpdateBook.mock.calls[0];
      const dueDate = callArgs[0].dueDate;
      const expectedDate = new Date();
      expectedDate.setDate(expectedDate.getDate() + 14);

      // ✅ Comparar solo la fecha (sin milisegundos exactos)
      expect(dueDate.toDateString()).toBe(expectedDate.toDateString());
    });

    it('should throw BadRequestException if book not found', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(loansService.borrowBook(1, 1)).rejects.toThrow(
        BadRequestException,
      );

      // ✅ No debe verificar préstamos ni crear loan
      expect(loansRepository.findLoansByOverdue).not.toHaveBeenCalled();
      expect(loansRepository.createLoanAndUpdateBook).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if no copies available', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(mockBookNoAvailable);

      // Act & Assert
      await expect(loansService.borrowBook(1, 1)).rejects.toThrow(
        BadRequestException,
      );

      expect(loansRepository.createLoanAndUpdateBook).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if user has overdue loans', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(mockBook);
      loansRepository.findLoansByOverdue.mockResolvedValue(2); // Tiene 2 vencidos

      // Act & Assert
      await expect(loansService.borrowBook(1, 1)).rejects.toThrow(
        BadRequestException,
      );

      expect(loansRepository.createLoanAndUpdateBook).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.findById.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(loansService.borrowBook(1, 1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // RETURN BOOK
  // ═══════════════════════════════════════════
  describe('returnBook', () => {
    it('should return book successfully without fine', async () => {
      // Arrange - Préstamo activo que NO está vencido
      const activeLoan = new LoanEntity({
        id: 1,
        userId: 1,
        bookId: 1,
        loanDate: new Date(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 días en el futuro
        returnDate: null,
        status: LoanStatus.ACTIVE,
        fine: 0,
      });

      const returnedLoan = new LoanEntity({
        ...activeLoan,
        returnDate: new Date(),
        status: LoanStatus.RETURNED,
        fine: 0,
      });

      loansRepository.findById.mockResolvedValue(activeLoan);
      loansRepository.updateLoanAndUpdateBook.mockResolvedValue(returnedLoan);

      // Act
      const result = await loansService.returnBook(1);

      // Assert
      expect(result.message).toBe('book received correctly');
      expect(result.loan).toEqual(returnedLoan);

      // Verifica que se actualizó con fine = 0
      expect(loansRepository.updateLoanAndUpdateBook).toHaveBeenCalledWith(
        {
          fine: 0,
          loanId: 1,
          returnDate: new Date(),
          status: LoanStatus.RETURNED,
        },
        { bookId: activeLoan.bookId, availableCopies: 1 },
      );
    });

    it('should calculate fine correctly for overdue loan', async () => {
      // Arrange - Préstamo vencido hace 3 días
      const daysLate = 3;
      const overdueLoan = new LoanEntity({
        id: 1,
        userId: 1,
        bookId: 1,
        loanDate: new Date(),
        dueDate: new Date(Date.now() - daysLate * 24 * 60 * 60 * 1000), // 3 días atrás
        returnDate: null,
        status: LoanStatus.OVERDUE,
        fine: 0,
      });

      loansRepository.findById.mockResolvedValue(overdueLoan);
      loansRepository.updateLoanAndUpdateBook.mockResolvedValue({
        ...overdueLoan,
        fine: 15, // 3 días * $5
        status: LoanStatus.RETURNED,
      });

      // Act
      await loansService.returnBook(1);

      // Assert - ✅ Verifica que calculó la multa correctamente
      expect(loansRepository.updateLoanAndUpdateBook).toHaveBeenCalledWith(
        expect.objectContaining({
          fine: daysLate * 5, // 3 días * $5 = $15
          status: LoanStatus.RETURNED,
        }),
        expect.any(Object),
      );
    });

    it('should calculate fine correctly for 1 day overdue', async () => {
      // Arrange - Vencido hace exactamente 1 día
      const oneDayOverdue = new LoanEntity({
        id: 1,
        userId: 1,
        bookId: 1,
        loanDate: new Date(),
        dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 día atrás
        returnDate: null,
        status: LoanStatus.OVERDUE,
        fine: 0,
      });

      loansRepository.findById.mockResolvedValue(oneDayOverdue);
      loansRepository.updateLoanAndUpdateBook.mockResolvedValue(oneDayOverdue);

      // Act
      await loansService.returnBook(1);

      // Assert
      expect(loansRepository.updateLoanAndUpdateBook).toHaveBeenCalledWith(
        expect.objectContaining({ fine: 5 }), // 1 día * $5
        expect.any(Object),
      );
    });

    it('should not apply fine if returned on time', async () => {
      // Arrange - Vence mañana
      const loanDueTomorrow = new LoanEntity({
        id: 1,
        userId: 1,
        bookId: 1,
        loanDate: new Date(),
        dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Mañana
        returnDate: null,
        status: LoanStatus.ACTIVE,
        fine: 0,
      });

      loansRepository.findById.mockResolvedValue(loanDueTomorrow);
      loansRepository.updateLoanAndUpdateBook.mockResolvedValue(
        loanDueTomorrow,
      );

      // Act
      await loansService.returnBook(1);

      // Assert - ✅ Multa debe ser 0
      expect(loansRepository.updateLoanAndUpdateBook).toHaveBeenCalledWith(
        expect.objectContaining({ fine: 0 }),
        expect.any(Object),
      );
    });

    it('should throw BadRequestException if loan not found', async () => {
      // Arrange
      loansRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(loansService.returnBook(999)).rejects.toThrow(
        BadRequestException,
      );

      expect(loansRepository.updateLoanAndUpdateBook).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      loansRepository.findById.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(loansService.returnBook(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
