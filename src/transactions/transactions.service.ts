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
import { Between, FindManyOptions, Repository } from 'typeorm';
import { Product } from 'src/products/entities/product.entity';
import { endOfDay, isValid, parseISO, startOfDay } from 'date-fns';
import { CouponsService } from 'src/coupons/coupons.service';

//REVISA ESTO PARA LAS FETCHAS DE FECHAS
@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionContents)
    private readonly transactionContentsRepository: Repository<TransactionContents>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly couponService: CouponsService,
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

        if (createTransactionDto.coupon) {
          const coupon = await this.couponService.applyCoupon(
            createTransactionDto.coupon,
          );
          const discountAmount = (coupon.percentage / 100) * total;
          transaction.discount = discountAmount;
          transaction.coupon = coupon.name;
          transaction.total -= discountAmount;
          if (!coupon) {
            throw new NotFoundException('Cupón no encontrado');
          }
        }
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

    if (transactionDate) {
      //Nos ayuda a obtener el inicio y el fin del dia para hacer la busqueda
      const date = parseISO(transactionDate);
      if (!isValid(date)) {
        throw new BadRequestException('Fecha de transacción inválida');
      }
      //Nos ayuda a obtener el inicio y el fin del dia para hacer la busqueda
      const start = startOfDay(date);
      const end = endOfDay(date);

      options.where = {
        transactionDate: Between(start, end),
      };
    }

    return this.transactionRepository.find(options);
  }

  async findOne(id: number) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: id },
      relations: {
        contents: { product: true },
      },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    return transaction;
  }

  async remove(id: number) {
    const transaction = await this.findOne(id);

    for (const contents of transaction.contents) {
      const product = await this.productRepository.findOneBy({
        id: contents.product.id,
      });

      // Restaurar inventario
      if (product) {
        product.inventory += contents.quantity;
        await this.productRepository.save(product);
      }
      const transactionContents =
        await this.transactionContentsRepository.findOneBy({ id: contents.id });
      if (transactionContents) {
        await this.transactionContentsRepository.remove(transactionContents);
      }
    }

    await this.transactionRepository.remove(transaction);
    return { message: 'Transaction removed successfully' };
  }
}
