import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { type Book } from 'src/generated/prisma/client';

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService) {}

  async create(
    createBookDto: CreateBookDto,
  ): Promise<{ message: string; bookId: number }> {
    try {
      const existingBook = await this.prisma.book.findUnique({
        where: { isbn: createBookDto.isbn },
      });

      if (existingBook) {
        throw new ConflictException(
          'The isbn is incorrect or is already registered',
        );
      }

      const book = await this.prisma.book.create({ data: createBookDto });
      if (!book) {
        throw new BadRequestException('Error to try create a book');
      }
      return { message: 'Book created succesfull', bookId: book.id };
    } catch (error) {
      console.error('Error to try create a book', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while create a book',
      );
    }
  }

  async findAll(
    skip: number,
    take: number,
    property: string,
    order: string,
  ): Promise<Book[]> {
    try {
      const books = await this.prisma.book.findMany({
        skip,
        take,
        orderBy: { [property]: order },
      });
      if (!books) {
        throw new BadRequestException('Error to try find all books');
      }
      return books;
    } catch (error) {
      console.error('Error to try find all books', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while get a books',
      );
    }
  }

  async findOne(id: number): Promise<Book> {
    try {
      const book = await this.prisma.book.findFirst({ where: { id } });
      if (!book) {
        throw new BadRequestException('Error to try get a book');
      }
      return book;
    } catch (error) {
      console.error('Error to try get a book', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while find a book',
      );
    }
  }

  async update(
    id: number,
    updateBookDto: UpdateBookDto,
  ): Promise<{ message: string; book: Book }> {
    try {
      const book = await this.prisma.book.update({
        where: { id },
        data: updateBookDto,
      });

      if (!book) {
        throw new NotFoundException('Error to try update a book');
      }
      return { message: 'book updated succesfull', book };
    } catch (error) {
      console.error('Error to try update books', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while update books',
      );
    }
  }

  async remove(id: number): Promise<{ message: string }> {
    try {
      const result = await this.prisma.book.deleteMany({ where: { id } });
      if (result.count === 0) {
        throw new BadRequestException('This book does not exist');
      }
      return { message: `Book deleted` };
    } catch (error) {
      console.error('Error to try update books', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'An error occurred while delete book',
      );
    }
  }
}
