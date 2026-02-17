import { Injectable } from '@nestjs/common';
import { IBooksRepository } from 'src/domain/interfaces/repositories/books.repository.interface';

import { PrismaService } from '../prisma/prisma.service';
import { BookEntity } from 'src/domain/entities/book.entity';
import { Book } from 'src/generated/prisma/client';
import { CreateBookDto } from 'src/shared/dto/book/create-book.dto';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';

@Injectable()
export class BooksRepository implements IBooksRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateBookDto): Promise<BookEntity> {
    const prismaBook: Book = await this.prisma.book.create({ data });
    return this.toDomain(prismaBook);
  }

  async findAll(
    skip: number,
    take: number,
    property: string,
    order: string,
  ): Promise<BookEntity[]> {
    const prismaBooks: Book[] = await this.prisma.book.findMany({
      skip,
      take,
      orderBy: { [property]: order },
    });
    return prismaBooks.map((book) => this.toDomain(book));
  }

  async findById(id: number): Promise<BookEntity | null> {
    const prismaBook: Book | null = await this.prisma.book.findUnique({
      where: { id },
    });
    return prismaBook ? this.toDomain(prismaBook) : null;
  }

  async findByIsbn(isbn: string): Promise<BookEntity | null> {
    const prismaBook: Book | null = await this.prisma.book.findUnique({
      where: { isbn },
    });
    return prismaBook ? this.toDomain(prismaBook) : null;
  }

  async update(id: number, data: UpdateBookDto): Promise<BookEntity> {
    const prismaBook: Book = await this.prisma.book.update({
      where: { id },
      data,
    });
    return this.toDomain(prismaBook);
  }

  async delete(id: number): Promise<void> {
    await this.prisma.book.delete({ where: { id } });
  }

  private toDomain(prismaBook: Book): BookEntity {
    return new BookEntity({
      id: prismaBook.id,
      title: prismaBook.tittle,
      author: prismaBook.author,
      isbn: prismaBook.isbn,
      category: prismaBook.category,
      availableCopies: prismaBook.availableCopies,
      totalCopies: prismaBook.totalCopies,
      createdAt: prismaBook.createdAt,
      slug: prismaBook.slug,
    });
  }
}
