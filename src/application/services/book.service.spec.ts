// src/application/services/books.service.spec.ts
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { IBooksRepository } from 'src/domain/interfaces/repositories/books.repository.interface';
import { BookEntity } from 'src/domain/entities/book.entity';

type MockedService<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any
    ? jest.MockedFunction<T[K]>
    : T[K];
};

describe('BooksService', () => {
  let booksService: BooksService;
  let booksRepository: MockedService<IBooksRepository>;

  // ─────────────────────────────────────────
  // Datos de prueba reutilizables
  // ─────────────────────────────────────────
  const mockBook = new BookEntity({
    id: 1,
    slug: 'clean-code',
    title: 'Clean Code',
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 3,
    totalCopies: 5,
    createdAt: new Date(),
  });

  const mockCreateBookDto = {
    slug: 'clean-code',
    tittle: 'Clean Code',
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 3,
    totalCopies: 5,
  };

  const mockUpdateBookDto = {
    title: 'Clean Code Updated',
    availableCopies: 5,
    bookId: 1,
  };

  beforeEach(() => {
    booksRepository = {
      findByIsbn: jest.fn(),
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    booksService = new BooksService(
      booksRepository as unknown as IBooksRepository,
    );
  });

  // ═══════════════════════════════════════════
  // CREATE
  // ═══════════════════════════════════════════
  describe('create', () => {
    it('should create book successfully', async () => {
      // Arrange
      booksRepository.findByIsbn.mockResolvedValue(null); // ISBN no existe
      booksRepository.create.mockResolvedValue(mockBook);

      // Act
      const result = await booksService.create(mockCreateBookDto);

      // Assert
      expect(result).toEqual({
        message: 'Book created succesfull',
        bookId: mockBook.id,
      });
      expect(booksRepository.findByIsbn).toHaveBeenCalledWith(
        mockCreateBookDto.isbn,
      );
      expect(booksRepository.create).toHaveBeenCalledWith(mockCreateBookDto);
    });

    it('should throw ConflictException if ISBN already exists', async () => {
      // Arrange
      booksRepository.findByIsbn.mockResolvedValue(mockBook); // ISBN ya existe

      // Act & Assert
      await expect(booksService.create(mockCreateBookDto)).rejects.toThrow(
        ConflictException,
      );

      // ✅ No debe intentar crear el libro
      expect(booksRepository.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if create returns null', async () => {
      // Arrange
      booksRepository.findByIsbn.mockResolvedValue(null);
      booksRepository.create.mockResolvedValue(null);

      // Act & Assert
      await expect(booksService.create(mockCreateBookDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.findByIsbn.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(booksService.create(mockCreateBookDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // FIND ALL
  // ═══════════════════════════════════════════
  describe('findAll', () => {
    it('should return all books successfully', async () => {
      // Arrange
      const mockBooks = [mockBook, { ...mockBook, id: 2 }];
      booksRepository.findAll.mockResolvedValue(mockBooks);

      // Act
      const result = await booksService.findAll(0, 10, 'tittle', 'asc');

      // Assert
      expect(result).toEqual(mockBooks);
      expect(booksRepository.findAll).toHaveBeenCalledWith(
        0,
        10,
        'tittle',
        'asc',
      );
    });

    it('should return empty array if no books', async () => {
      // Arrange
      booksRepository.findAll.mockResolvedValue([]);

      // Act
      const result = await booksService.findAll(0, 10, 'tittle', 'asc');

      // Assert
      expect(result).toEqual([]);
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.findAll.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(
        booksService.findAll(0, 10, 'tittle', 'asc'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  // ═══════════════════════════════════════════
  // FIND ONE
  // ═══════════════════════════════════════════
  describe('findOne', () => {
    it('should return book by id successfully', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(mockBook);

      // Act
      const result = await booksService.findOne(1);

      // Assert
      expect(result).toEqual(mockBook);
      expect(booksRepository.findById).toHaveBeenCalledWith(1);
    });

    it('should throw BadRequestException if book not found', async () => {
      // Arrange
      booksRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(booksService.findOne(999)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.findById.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(booksService.findOne(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // UPDATE
  // ═══════════════════════════════════════════
  describe('update', () => {
    it('should update book successfully', async () => {
      // Arrange
      const updatedBook = new BookEntity({
        ...mockBook,
        title: 'Clean Code Updated',
        availableCopies: 5,
      });
      booksRepository.update.mockResolvedValue(updatedBook);

      // Act
      const result = await booksService.update(1, mockUpdateBookDto);

      // Assert
      expect(result).toEqual({
        message: 'book updated succesfull',
        book: updatedBook,
      });
      expect(booksRepository.update).toHaveBeenCalledWith(1, mockUpdateBookDto);
    });

    it('should throw NotFoundException if book not found', async () => {
      // Arrange
      booksRepository.update.mockResolvedValue(null);

      // Act & Assert
      await expect(booksService.update(999, mockUpdateBookDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.update.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(booksService.update(1, mockUpdateBookDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ═══════════════════════════════════════════
  // REMOVE
  // ═══════════════════════════════════════════
  describe('remove', () => {
    it('should delete book successfully', async () => {
      // Arrange
      booksRepository.delete.mockResolvedValue(undefined);

      // Act
      const result = await booksService.remove(1);

      // Assert
      expect(result).toEqual({ message: 'Book deleted' });
      expect(booksRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      // Arrange
      booksRepository.delete.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(booksService.remove(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
