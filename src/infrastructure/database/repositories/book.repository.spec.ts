// src/infrastructure/database/repositories/books.repository.spec.ts
import { BooksRepository } from './books.repository';
import { PrismaService } from '../prisma/prisma.service';
import { BookEntity } from 'src/domain/entities/book.entity';
import { Book } from 'src/generated/prisma/client';

//  Tipo helper para mockear Prisma
type MockPrismaService = {
  book: {
    create: jest.MockedFunction<PrismaService['book']['create']>;
    findMany: jest.MockedFunction<PrismaService['book']['findMany']>;
    findUnique: jest.MockedFunction<PrismaService['book']['findUnique']>;
    update: jest.MockedFunction<PrismaService['book']['update']>;
    delete: jest.MockedFunction<PrismaService['book']['delete']>;
  };
};

describe('BooksRepository', () => {
  let booksRepository: BooksRepository;
  let prisma: MockPrismaService;

  // ─────────────────────────────────────────
  // Datos de prueba - simula lo que retorna Prisma
  // ─────────────────────────────────────────
  const mockPrismaBook: Book = {
    id: 1,
    slug: 'clean-code',
    tittle: 'Clean Code',
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 3,
    totalCopies: 5,
    createdAt: new Date('2024-01-01'),
  };

  // Lo que esperamos recibir después del mapeo toDomain
  const mockBookEntity = new BookEntity({
    id: 1,
    slug: 'clean-code',
    title: 'Clean Code', //  toDomain mapea "tittle" → "title"
    author: 'Robert Martin',
    isbn: '9780132350884',
    category: ['programming'],
    availableCopies: 3,
    totalCopies: 5,
    createdAt: new Date('2024-01-01'),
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
    availableCopies: 1,
    bookId: 1,
  };

  beforeEach(() => {
    //  Mock de Prisma - simula la BD sin conectarse
    prisma = {
      book: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    booksRepository = new BooksRepository(prisma as unknown as PrismaService);
  });

  // ═══════════════════════════════════════════
  // CREATE
  // ═══════════════════════════════════════════
  describe('create', () => {
    it('should create book and return BookEntity', async () => {
      // Arrange - Prisma retorna el libro creado
      prisma.book.create.mockResolvedValue(mockPrismaBook);

      // Act
      const result = await booksRepository.create(mockCreateBookDto);

      // Assert
      expect(result).toBeInstanceOf(BookEntity); //  Retorna BookEntity, no tipo Prisma
      expect(result).toEqual(mockBookEntity);
      expect(prisma.book.create).toHaveBeenCalledWith({
        data: mockCreateBookDto,
      });
    });

    it('should map prisma fields correctly to BookEntity', async () => {
      // Arrange
      prisma.book.create.mockResolvedValue(mockPrismaBook);

      // Act
      const result = await booksRepository.create(mockCreateBookDto);

      // Assert -  Verifica que el mapeo toDomain es correcto
      expect(result.id).toBe(mockPrismaBook.id);
      expect(result.title).toBe(mockPrismaBook.tittle); // tittle → title
      expect(result.author).toBe(mockPrismaBook.author);
      expect(result.isbn).toBe(mockPrismaBook.isbn);
      expect(result.availableCopies).toBe(mockPrismaBook.availableCopies);
      expect(result.totalCopies).toBe(mockPrismaBook.totalCopies);
    });
  });

  // ═══════════════════════════════════════════
  // FIND ALL
  // ═══════════════════════════════════════════
  describe('findAll', () => {
    it('should return array of BookEntity', async () => {
      // Arrange
      const mockPrismaBooks = [
        mockPrismaBook,
        { ...mockPrismaBook, id: 2, isbn: '9780132350885' },
      ];
      prisma.book.findMany.mockResolvedValue(mockPrismaBooks);

      // Act
      const result = await booksRepository.findAll(0, 10, 'tittle', 'asc');

      // Assert
      expect(result).toHaveLength(2);
      result.forEach((book) => expect(book).toBeInstanceOf(BookEntity));
      expect(prisma.book.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { tittle: 'asc' },
      });
    });

    it('should return empty array if no books', async () => {
      // Arrange
      prisma.book.findMany.mockResolvedValue([]);

      // Act
      const result = await booksRepository.findAll(0, 10, 'tittle', 'asc');

      // Assert
      expect(result).toEqual([]);
    });

    it('should pass pagination params correctly to Prisma', async () => {
      // Arrange
      prisma.book.findMany.mockResolvedValue([mockPrismaBook]);

      // Act
      await booksRepository.findAll(5, 20, 'author', 'desc');

      // Assert -  Verifica que los parámetros llegan correctamente a Prisma
      expect(prisma.book.findMany).toHaveBeenCalledWith({
        skip: 5,
        take: 20,
        orderBy: { author: 'desc' },
      });
    });
  });

  // ═══════════════════════════════════════════
  // FIND BY ID
  // ═══════════════════════════════════════════
  describe('findById', () => {
    it('should return BookEntity if found', async () => {
      // Arrange
      prisma.book.findUnique.mockResolvedValue(mockPrismaBook);

      // Act
      const result = await booksRepository.findById(1);

      // Assert
      expect(result).toBeInstanceOf(BookEntity);
      expect(result).toEqual(mockBookEntity);
      expect(prisma.book.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return null if book not found', async () => {
      // Arrange
      prisma.book.findUnique.mockResolvedValue(null);

      // Act
      const result = await booksRepository.findById(999);

      // Assert
      expect(result).toBeNull();
    });
  });

  // ═══════════════════════════════════════════
  // FIND BY ISBN
  // ═══════════════════════════════════════════
  describe('findByIsbn', () => {
    it('should return BookEntity if found', async () => {
      // Arrange
      prisma.book.findUnique.mockResolvedValue(mockPrismaBook);

      // Act
      const result = await booksRepository.findByIsbn('9780132350884');

      // Assert
      expect(result).toBeInstanceOf(BookEntity);
      expect(prisma.book.findUnique).toHaveBeenCalledWith({
        where: { isbn: '9780132350884' },
      });
    });

    it('should return null if ISBN not found', async () => {
      // Arrange
      prisma.book.findUnique.mockResolvedValue(null);

      // Act
      const result = await booksRepository.findByIsbn('0000000000000');

      // Assert
      expect(result).toBeNull();
    });
  });

  // ═══════════════════════════════════════════
  // UPDATE
  // ═══════════════════════════════════════════
  describe('update', () => {
    it('should update book and return BookEntity', async () => {
      // Arrange
      const updatedPrismaBook: Book = {
        ...mockPrismaBook,
        tittle: 'Clean Code Updated',
        availableCopies: 5,
      };
      prisma.book.update.mockResolvedValue(updatedPrismaBook);

      // Act
      const result = await booksRepository.update(1, mockUpdateBookDto);

      // Assert
      expect(result).toBeInstanceOf(BookEntity);
      expect(result.title).toBe('Clean Code Updated'); //  Verifica el mapeo
      expect(result.availableCopies).toBe(5);
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: mockUpdateBookDto,
      });
    });
  });

  // ═══════════════════════════════════════════
  // DELETE
  // ═══════════════════════════════════════════
  describe('delete', () => {
    it('should delete book successfully', async () => {
      // Arrange
      prisma.book.delete.mockResolvedValue(mockPrismaBook);

      // Act
      await booksRepository.delete(1);

      // Assert
      expect(prisma.book.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return void after deletion', async () => {
      // Arrange
      prisma.book.delete.mockResolvedValue(mockPrismaBook);

      // Act
      const result = await booksRepository.delete(1);

      // Assert
      expect(result).toBeUndefined(); //  delete retorna void
    });
  });
});
