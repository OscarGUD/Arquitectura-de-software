import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { BooksService } from 'src/application/services/books.service';
import { CreateBookDto } from 'src/shared/dto/book/create-book.dto';
import { UpdateBookDto } from 'src/shared/dto/book/update-book.dto';
import { AuthGuard } from 'src/presentation/controllers/guard/auth.guard';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @UseGuards(AuthGuard)
  @Post()
  create(@Body() createBookDto: CreateBookDto) {
    return this.booksService.create(createBookDto);
  }

  @UseGuards(AuthGuard)
  @Get()
  findAll(
    @Query('skip') skip: string,
    @Query('take') take: string,
    @Query('property') property: string,
    @Query('order') order: string,
  ) {
    return this.booksService.findAll(+skip, +take, property, order);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.booksService.findOne(+id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateBookDto: UpdateBookDto) {
    return this.booksService.update(+id, updateBookDto);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.booksService.remove(+id);
  }
}
