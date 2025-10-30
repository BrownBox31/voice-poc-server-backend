import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Request, UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { ModelService } from './model.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { CreateModelVinMapDto } from './dto/create-model-vin-map.dto';
import { CreateMultipleModelVinMapDto } from './dto/create-multiple-model-vin-map.dto';
import { CreateModelChecklistItemMapDto } from './dto/create-model-checklist-item-map.dto';
import { UseInterceptors } from '@nestjs/common';
import {
  FileInterceptor,
  AnyFilesInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { UploadedFiles } from '@nestjs/common';

@Controller('model')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class ModelController {
  constructor(private readonly modelService: ModelService) {}

  /**
   *
   * @param createModelDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Model))
  @Post('create')
  create(
    @Body() createModelDto: CreateModelDto,
    @Request() req: ExpressRequest,
  ) {
    console.log('inside createModel');
    return this.modelService.create(createModelDto, req);
  }

  /**
   *
   * @param createModelVinMapDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.ModelVinMap))
  @Post('create-vin-map')
  createVinMap(
    @Body() createModelVinMapDto: CreateModelVinMapDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.modelService.createModelVinMap(createModelVinMapDto, req);
    } catch (error) {
      console.log('error in createVinMap', error);
      return error;
    }
  }

  /**
   *
   * @param createMultiipleModelVinMapDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.create, Subjects.ModelVinMap))
  @Post('create-multiple-model-vin-map')
  createMultipleModelVinMaps(
    @Body() createMultiipleModelVinMapDto: CreateMultipleModelVinMapDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.modelService.createMultipleModelVinMap(
        createMultiipleModelVinMapDto,
        req,
      );
    } catch (error) {
      console.log('error in createVinMap', error);
      return error;
    }
  }

  /**
   *
   * @param queryParams
   */
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Model))
  @Get('all')
  findAll(@Query() queryParams: Record<string, any>,
  @Request() req: ExpressRequest) {
    console.log('inside findAll');
    try {
      const user = req.user
      if(!user) throw new UnauthorizedException("user is requried")
      let take = 200;
      let skip = 0;
      if (queryParams.take) {
        take = Number(queryParams.take);
      }
      if (queryParams.skip) {
        skip = Number(queryParams.skip);
      }
      let companyId = user.company;
      return this.modelService.findAll(companyId, skip, take);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      }
    }
  }

  /**
   *
   * @param queryParams
   */
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Model))
  @Get('model-vin-maps/all')
  findAllModelVinMaps(@Query() queryParams: Record<string, any>) {
    try {
      let take = 200;
      let skip = 0;
      let order = 'model_id';
      let dir = 'asc';
      if (queryParams.take) {
        take = Number(queryParams.take);
      }
      if (queryParams.skip) {
        skip = Number(queryParams.skip);
      }
      if (queryParams.order && typeof queryParams.order === 'string') {
        order = queryParams.order;
      }
      if (queryParams.dir && typeof queryParams.dir === 'string') {
        dir = queryParams.dir;
      }
      return this.modelService.findAllModelVinMaps(skip, take, order, dir);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      }
    }
  }

  /**
   *
   * @param id
   */
  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Model))
  @Get(':id')
  findOne(@Param('id') id: string) {
    try {
      return this.modelService.findOne(+id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        return error;
      }
    }
  }

  /**
   *
   * @param id
   * @param updateModelDto
   * @param req
   */
  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Model))
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateModelDto: UpdateModelDto,
    @Request() req: ExpressRequest,
  ) {
    return this.modelService.update(+id, updateModelDto, req);
  }

  /**
   *
   * @param id
   * @param body
   * @param file
   * @param req
   */
  // @CheckPolicies((ability) => ability.can(Action.create, Subjects.Model))
  // @Post(':id/images')
  // // @UseInterceptors(FileInterceptor('images'))
  // @UseInterceptors(AnyFilesInterceptor())
  // // @UseInterceptors(FilesInterceptor('items'))
  // addModelImage(
  //   @Param('id') id: number,
  //   @Body() body: any,
  //   // @UploadedFiles() files: Array<Express.Multer.File>,
  //   @UploadedFiles() file: Express.Multer.File,
  //   @Request() req: ExpressRequest,
  // ) {
  //   try {
  //     const items: any[] = [];
  //     // Iterate over body
  //     // for (const obj of body.items) {
  //     //   console.log('object is ', obj);
  //     //   console.log('object keys are ', Object.keys(obj));
  //     //   console.log('object values are ', Object.values(obj));
  //     // }
  //     // files.forEach((file) => {
  //     //   const match = file.fieldname.match(/^items\[(\d+)\]\[image\]$/);
  //     //   if (match) {
  //     //     const index = parseInt(match[1]);
  //     //     if (!items[index]) items[index] = {};
  //     //     items[index].image = file;
  //     //   }
  //     // });
  //     // console.log('items are', items);
  //     // return 0;
  //     // body.items.forEach((item: any) => {
  //     //   console.log('current item is ', item);
  //     //   // console.log('item keys are', item[0], item[1]);
  //     //   console.log('item keys are', Object.keys(item));
  //     //   Object.keys(item).forEach((key) => {
  //     //     console.log('value of key is ', item[key]);
  //     //   });
  //     // });
  //     // console.log('items are', items);
  //     //
  //     // // Then, associate uploaded files with the right index
  //     // files.forEach((file) => {
  //     //   const match = file.fieldname.match(/^items\[(\d+)\]\[image\]$/);
  //     //   if (match) {
  //     //     const index = parseInt(match[1]);
  //     //     if (!items[index]) items[index] = {};
  //     //     items[index].image = file;
  //     //   }
  //     // });
  //
  //     // TODO: figure out a way to upload multiple files for multipe view direction in a single request
  //
  //     console.log('Final items:', body.view);
  //     const fileObject = {
  //       view: String,
  //       file: file,
  //     };
  //     const fileUpload: any = Object.create(fileObject);
  //     fileUpload.view = body.view;
  //     fileUpload.file = file;
  //     console.log('fileUpload is ', fileUpload);
  //     return this.modelService.uploadModelImage(id, fileUpload, req);
  //   } catch (error) {
  //     return error;
  //   }
  // }

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Model))
  @Post(':id/images')
  @UseInterceptors(AnyFilesInterceptor()) // Handle multiple files
  async addModelImage(
    @Param('id') id: number,
    @Body() body: any,
    @UploadedFiles() files: Express.Multer.File[], // Access all uploaded files
    @Request() req: ExpressRequest,
  ) {
    try {
      const uploadedImages: any[] = [];

      files.forEach((file, index) => {
        const view =
          body.images && body.images[index] && body.images[index].view;

        if (view) {
          uploadedImages.push({
            view,
            file,
          });
        } else {
          console.warn(`No view found for image at index ${index}`);
        }
      });

      if (uploadedImages.length > 0) {
        const uploadResults = await Promise.all(
          uploadedImages.map(async (imageData) => {
            const { view, file } = imageData;
            return this.modelService.uploadModelImage(id, { view, file }, req);
          }),
        );

        return { success: true, uploads: uploadResults };
      } else {
        throw new Error('No valid images to upload');
      }
    } catch (error) {
      console.error('Error in addModelImage:', error);
      return { success: false, message: error.message };
    }
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Model))
  // TODO: find a better way to handle model view to checklist item map permissions
  @Post(':id/checklist-item-map')
  createModelViewChecklistItemMap(
    @Param('id') id: number,
    @Body() createModelViewChecklistItemMapDto: CreateModelChecklistItemMapDto,
    @Request() req: ExpressRequest,
  ) {
    try {
      return this.modelService.createModelChecklistITemMap(
        id,
        createModelViewChecklistItemMapDto,
        req,
      );
    } catch (error) {
      return error;
    }
  }

  @Get('image/:id')
  getSomeData() {
    return this.modelService.findOne(3);
  }
  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.Model))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.modelService.remove(+id);
  }
}
