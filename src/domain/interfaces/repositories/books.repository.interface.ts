import { CreateBookDto } from 'src/shared/dto/book/create-book.dto';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';
import { BookEntity } from '../../entities/book.entity';

export interface IBooksRepository {
  create(data: CreateBookDto): Promise<BookEntity | null>;
  findAll(
    skip: number,
    take: number,
    property: string,
    order: string,
  ): Promise<BookEntity[]>;
  findById(id: number): Promise<BookEntity | null>;
  findByIsbn(isbn: string): Promise<BookEntity | null>;
  update(id: number, data: UpdateBookDto): Promise<BookEntity | null>;
  delete(id: number): Promise<void>;
}
