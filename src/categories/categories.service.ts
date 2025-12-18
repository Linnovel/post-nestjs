import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Repository } from 'typeorm';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRespository: Repository<Category>,
  ) {}
  create(createCategoryDto: CreateCategoryDto) {
    const category = new Category();
    category.name = createCategoryDto.name;
    return this.categoryRespository.save(category);
  }

  findAll() {
    return this.categoryRespository.find();
  }

  async findOne(id: number) {
    const category = await this.categoryRespository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`Category with id ${id} not found`);
    }
    return category;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async update(id: number, updateCategoryDto: UpdateCategoryDto) {
    const updateCategory = await this.findOne(id);
    updateCategory.name = updateCategoryDto.name;
    await this.categoryRespository.save(updateCategory);
    return updateCategory;
  }

  async remove(id: number) {
    const category = await this.findOne(id);
    await this.categoryRespository.remove(category);
    return 'Categoria Elminada';
  }
}
