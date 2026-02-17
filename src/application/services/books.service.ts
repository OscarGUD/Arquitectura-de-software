import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { type IBooksRepository } from 'src/domain/interfaces/repositories/books.repository.interface';

import { BookEntity } from 'src/domain/entities/book.entity';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';
import { CreateBookDto } from 'src/shared/dto/book/create-book.dto';

@Injectable()
export class BooksService {
  constructor(
    @Inject('IBooksRepository')
    private booksRepository: IBooksRepository,
  ) {}

  async create(
    createBookDto: CreateBookDto,
  ): Promise<{ message: string; bookId: number }> {
    const { isbn } = createBookDto;

    try {
      const existingBook = await this.booksRepository.findByIsbn(isbn);

      if (existingBook) {
        throw new ConflictException(
          'The isbn is incorrect or is already registered',
        );
      }

      const book = await this.booksRepository.create(createBookDto);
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
  ): Promise<BookEntity[]> {
    try {
      const books = await this.booksRepository.findAll(
        skip,
        take,
        property,
        order,
      );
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

  async findOne(id: number): Promise<BookEntity> {
    try {
      const book = await this.booksRepository.findById(id);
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
  ): Promise<{ message: string; book: BookEntity }> {
    try {
      const book = await this.booksRepository.update(id, updateBookDto);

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
      await this.booksRepository.delete(id);
      // await this.prisma.book.deleteMany({ where: { id } });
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
