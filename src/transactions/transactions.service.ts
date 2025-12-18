/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Transaction,
  TransactionContents,
} from './entities/transaction.entity';
import { FindManyOptions, Repository } from 'typeorm';
import { Product } from 'src/products/entities/product.entity';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionContents)
    private readonly transactionContentsRepository: Repository<TransactionContents>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(createTransactionDto: CreateTransactionDto) {
    await this.productRepository.manager.transaction(
      async (transactionalEntityManager) => {
        const transaction = new Transaction();
        const total = createTransactionDto.contents.reduce(
          (total, item) => total + item.quantity * item.price,
          0,
        );
        transaction.total = createTransactionDto.total;
        transaction.total = total;

        const transactionContents: TransactionContents[] = [];

        for (const contents of createTransactionDto.contents) {
          const product = await transactionalEntityManager.findOneBy(Product, {
            id: contents.productId,
          });

          const errors: string[] = [];

          if (!product) {
            throw new NotFoundException(errors.push('El producto no existe'));
          }

          if (product.inventory < contents.quantity) {
            throw new BadRequestException(
              `El articulo ${product.name} excede la cantidad disponible`,
            );
          }

          if (contents.quantity > product.inventory) {
            errors.push(
              `La cantidad del producto ${product.name} excede el inventario disponible`,
            );
          }

          if (errors.length) {
            throw new BadRequestException(errors);
          }

          // Actualiza inventario
          product.inventory -= contents.quantity;
          await transactionalEntityManager.save(product);

          const transactionContent = new TransactionContents();
          transactionContent.price = contents.price;
          transactionContent.product = product;
          transactionContent.quantity = contents.quantity;
          transactionContent.transaction = transaction;

          transactionContents.push(transactionContent);
        }

        // Guarda la transacción solo si todas las validaciones pasaron
        await transactionalEntityManager.save(transaction);
        await transactionalEntityManager.save(transactionContents);
      },
    );

    return 'Venta Almacenada Correctamente';
  }

  findAll(transactionDate: string) {
    const options: FindManyOptions<Transaction> = {
      relations: {
        contents: {
          product: true,
        },
      },
    };
    return this.transactionRepository.find(options);
  }

  findOne(id: number) {
    return `This action returns a #${id} transaction`;
  }

  update(id: number, updateTransactionDto: UpdateTransactionDto) {
    return `This action updates a #${id} transaction`;
  }

  remove(id: number) {
    return `This action removes a #${id} transaction`;
  }
}
