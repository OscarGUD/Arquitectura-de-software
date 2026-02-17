export class BookEntity {
  public readonly id: number;
  public readonly title: string;
  public readonly author: string;
  public readonly isbn: string;
  public readonly category: string[];
  public readonly availableCopies: number;
  public readonly totalCopies: number;
  public readonly createdAt: Date;
  public readonly slug: string;

  constructor(data: {
    slug: string;
    id: number;
    title: string;
    author: string;
    isbn: string;
    category: string[];
    availableCopies: number;
    totalCopies: number;
    createdAt: Date;
  }) {
    Object.assign(this, data);
  }
}
