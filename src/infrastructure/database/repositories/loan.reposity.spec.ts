/* eslint-disable @typescript-eslint/no-unsafe-argument */
// src/infrastructure/database/repositories/loans.repository.spec.ts

import { PrismaService } from '../prisma/prisma.service';
import { LoanEntity } from 'src/domain/entities/loan.entity';
import { Loan } from 'src/generated/prisma/client';
import { LoanRepository } from './loan.repository';
import { Decimal } from '@prisma/client/runtime/client';
import { LoanStatus } from 'src/domain/enums/loan-status.enum';

type MockPrismaService = {
  loan: {
    count: jest.MockedFunction<PrismaService['loan']['count']>;
    findUnique: jest.MockedFunction<PrismaService['loan']['findUnique']>;
  };
  $transaction: jest.MockedFunction<PrismaService['$transaction']>;
};

describe('LoanRepository', () => {
  let loanRepository: LoanRepository;
  let prisma: MockPrismaService;

  // ─────────────────────────────────────────
  // Datos de prueba
  // ─────────────────────────────────────────
  const mockPrismaLoan: Loan = {
    id: 1,
    userId: 1,
    bookId: 1,
    loanDate: new Date('2024-01-01'),
    dueDate: new Date('2024-01-15'),
    returnDate: null,
    status: LoanStatus.ACTIVE,
    fine: new Decimal(0), //  Prisma usa Decimal
  };

  const mockLoanEntity = new LoanEntity({
    id: 1,
    userId: 1,
    bookId: 1,
    loanDate: new Date('2024-01-01'),
    dueDate: new Date('2024-01-15'),
    returnDate: null,
    status: LoanStatus.ACTIVE,
    fine: 0, //  LoanEntity usa number
  });

  const mockCreateLoanDto = {
    userId: 1,
    bookId: 1,
    dueDate: new Date('2024-01-15'),
  };

  const mockUpdateLoanDto = {
    loanId: 1,
    returnDate: new Date('2024-01-10'),
    status: LoanStatus.RETURNED,
    fine: 0,
  };

  const mockUpdateBookDto = {
    bookId: 1,
    availableCopies: 1,
  };

  beforeEach(() => {
    prisma = {
      loan: {
        count: jest.fn(),
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    loanRepository = new LoanRepository(prisma as unknown as PrismaService);
  });

  // ═══════════════════════════════════════════
  // FIND LOANS BY OVERDUE
  // ═══════════════════════════════════════════
  describe('findLoansByOverdue', () => {
    it('should return count of overdue loans', async () => {
      // Arrange
      prisma.loan.count.mockResolvedValue(3);

      // Act
      const result = await loanRepository.findLoansByOverdue(
        LoanStatus.OVERDUE,
        1,
      );

      // Assert
      expect(result).toBe(3);
      expect(prisma.loan.count).toHaveBeenCalledWith({
        where: { id: 1, status: LoanStatus.OVERDUE },
      });
    });

    it('should return 0 if no overdue loans', async () => {
      // Arrange
      prisma.loan.count.mockResolvedValue(0);

      // Act
      const result = await loanRepository.findLoansByOverdue(
        LoanStatus.OVERDUE,
        1,
      );

      // Assert
      expect(result).toBe(0);
    });
  });

  // ═══════════════════════════════════════════
  // FIND BY ID
  // ═══════════════════════════════════════════
  describe('findById', () => {
    it('should return LoanEntity if found', async () => {
      // Arrange
      prisma.loan.findUnique.mockResolvedValue(mockPrismaLoan);

      // Act
      const result = await loanRepository.findById(1);

      // Assert
      expect(result).toBeInstanceOf(LoanEntity);
      expect(result).toEqual(mockLoanEntity);
      expect(prisma.loan.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return null if loan not found', async () => {
      // Arrange
      prisma.loan.findUnique.mockResolvedValue(null);

      // Act
      const result = await loanRepository.findById(999);

      // Assert
      expect(result).toBeNull();
    });

    it('should map Decimal fine to number in LoanEntity', async () => {
      // Arrange - Loan con multa
      const prismaLoanWithFine: Loan = {
        ...mockPrismaLoan,
        fine: new Decimal(15.5), //  Prisma Decimal
      };
      prisma.loan.findUnique.mockResolvedValue(prismaLoanWithFine);

      // Act
      const result = await loanRepository.findById(1);

      // Assert -  Verifica que Decimal se convierte a number
      expect(typeof result?.fine).toBe('number');
      expect(result?.fine).toBe(15.5);
    });
  });

  // ═══════════════════════════════════════════
  // CREATE LOAN AND UPDATE BOOK
  // ═══════════════════════════════════════════
  describe('createLoanAndUpdateBook', () => {
    it('should create loan and decrement book copies in transaction', async () => {
      // Arrange
      const mockTx = {
        loan: { create: jest.fn().mockResolvedValue(mockPrismaLoan) },
        book: { update: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx as any);
      });

      // Act
      const result = await loanRepository.createLoanAndUpdateBook(
        mockCreateLoanDto,
        mockUpdateBookDto,
      );

      // Assert
      expect(result).toBeInstanceOf(LoanEntity);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should create loan with correct data', async () => {
      // Arrange
      const mockTx = {
        loan: { create: jest.fn().mockResolvedValue(mockPrismaLoan) },
        book: { update: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx as any);
      });

      // Act
      await loanRepository.createLoanAndUpdateBook(
        mockCreateLoanDto,
        mockUpdateBookDto,
      );

      // Assert -  Verifica datos del loan creado
      expect(mockTx.loan.create).toHaveBeenCalledWith({
        data: {
          bookId: mockCreateLoanDto.bookId,
          userId: mockCreateLoanDto.userId,
          dueDate: mockCreateLoanDto.dueDate,
        },
      });

      //  Verifica que decrementó las copias disponibles
      expect(mockTx.book.update).toHaveBeenCalledWith({
        where: { id: mockUpdateBookDto.bookId },
        data: { availableCopies: { decrement: 1 } },
      });
    });

    it('should return null if transaction returns null', async () => {
      // Arrange
      prisma.$transaction.mockResolvedValue(null);

      // Act
      const result = await loanRepository.createLoanAndUpdateBook(
        mockCreateLoanDto,
        mockUpdateBookDto,
      );

      // Assert
      expect(result).toBeNull();
    });

    it('should rollback if book update fails', async () => {
      // Arrange
      prisma.$transaction.mockImplementation(async (callback) => {
        const mockTx = {
          loan: { create: jest.fn().mockResolvedValue(mockPrismaLoan) },
          book: { update: jest.fn().mockRejectedValue(new Error('DB error')) },
        };
        return callback(mockTx as any);
      });

      // Act & Assert
      await expect(
        loanRepository.createLoanAndUpdateBook(
          mockCreateLoanDto,
          mockUpdateBookDto,
        ),
      ).rejects.toThrow('DB error');
    });
  });

  // ═══════════════════════════════════════════
  // UPDATE LOAN AND UPDATE BOOK
  // ═══════════════════════════════════════════
  describe('updateLoanAndUpdateBook', () => {
    it('should update loan and increment book copies in transaction', async () => {
      // Arrange
      const returnedPrismaLoan: Loan = {
        ...mockPrismaLoan,
        returnDate: new Date('2024-01-10'),
        status: LoanStatus.RETURNED,
      };

      const mockTx = {
        loan: { update: jest.fn().mockResolvedValue(returnedPrismaLoan) },
        book: { update: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx as any);
      });

      // Act
      const result = await loanRepository.updateLoanAndUpdateBook(
        mockUpdateLoanDto,
        mockUpdateBookDto,
      );

      // Assert
      expect(result).toBeInstanceOf(LoanEntity);
      expect(result?.status).toBe(LoanStatus.RETURNED);
    });

    it('should update loan with correct data', async () => {
      // Arrange
      const mockTx = {
        loan: { update: jest.fn().mockResolvedValue(mockPrismaLoan) },
        book: { update: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx as any);
      });

      // Act
      await loanRepository.updateLoanAndUpdateBook(
        mockUpdateLoanDto,
        mockUpdateBookDto,
      );

      // Assert -  Verifica datos del loan actualizado
      expect(mockTx.loan.update).toHaveBeenCalledWith({
        where: { id: mockUpdateLoanDto.loanId },
        data: {
          returnDate: mockUpdateLoanDto.returnDate,
          status: mockUpdateLoanDto.status,
          fine: mockUpdateLoanDto.fine,
        },
      });

      //  Verifica que incrementó las copias disponibles
      expect(mockTx.book.update).toHaveBeenCalledWith({
        where: { id: mockUpdateBookDto.bookId },
        data: {
          availableCopies: { increment: mockUpdateBookDto.availableCopies },
        },
      });
    });

    it('should calculate and apply fine correctly', async () => {
      // Arrange - Loan con multa de $15 (3 días * $5)
      const overdueLoanDto = {
        ...mockUpdateLoanDto,
        fine: 15,
        status: LoanStatus.RETURNED,
      };

      const prismaLoanWithFine: Loan = {
        ...mockPrismaLoan,
        fine: new Decimal(15),
        status: LoanStatus.RETURNED,
      };

      const mockTx = {
        loan: { update: jest.fn().mockResolvedValue(prismaLoanWithFine) },
        book: { update: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementation(async (callback) => {
        return callback(mockTx as any);
      });

      // Act
      const result = await loanRepository.updateLoanAndUpdateBook(
        overdueLoanDto,
        mockUpdateBookDto,
      );

      // Assert -  Verifica que la multa se guardó y mapeó correctamente
      expect(result?.fine).toBe(15);
      expect(mockTx.loan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          data: expect.objectContaining({ fine: 15 }),
        }),
      );
    });

    it('should rollback if loan update fails', async () => {
      // Arrange
      prisma.$transaction.mockImplementation(async (callback) => {
        const mockTx = {
          loan: { update: jest.fn().mockRejectedValue(new Error('DB error')) },
          book: { update: jest.fn().mockResolvedValue({}) },
        };
        return callback(mockTx as any);
      });

      // Act & Assert
      await expect(
        loanRepository.updateLoanAndUpdateBook(
          mockUpdateLoanDto,
          mockUpdateBookDto,
        ),
      ).rejects.toThrow('DB error');
    });
  });
});
