import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateBookDto {
  @IsString()
  slug: string;

  @IsString()
  @IsNotEmpty()
  tittle: string;

  @IsString()
  @IsNotEmpty()
  author: string;

  @IsString()
  isbn: string;

  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  category: string[];

  @IsNumber()
  @IsOptional()
  availableCopies?: number;
}
