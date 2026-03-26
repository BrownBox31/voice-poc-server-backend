import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request as ExpressRequest } from 'express';
import { CreateModelVinMapDto } from './dto/create-model-vin-map.dto';
import { CreateMultipleModelVinMapDto } from './dto/create-multiple-model-vin-map.dto';
import { CreateModelChecklistItemMapDto } from './dto/create-model-checklist-item-map.dto';
// import { WebsocketGateway } from 'src/websocket/websocket.gateway';
import { S3Service } from '../utils/uploadToS3.service';

@Injectable()
export class ModelService {
  s3Service = new S3Service();

  constructor(
    private prisma: PrismaService,
    // private websocketGateway: WebsocketGateway,
  ) {}

  async create(createModelDto: CreateModelDto, req: ExpressRequest) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }

    // console.log("company from token is", user)
    try {
      // TODO: find a better way to suport date and
      //  replace datetime with date or year if possible
      const isoDate = new Date(createModelDto.modelYear).toISOString();
      const newModel = await this.prisma.model.create({
        data: {
          modelName: createModelDto.modelName,
          modelCode: createModelDto.modelCode,
          // modelYear: createModelDto.modelYear,
          modelYear: isoDate,
          modelMaker: createModelDto.modelMaker,
          createdBy: user?.id,
          created_at: new Date(),
          company: user.company,
        },
      });

      // if (!newModel) {
      //   throw Error('unable to create model');
      // }
      return newModel;
    } catch (error) {
      console.log(error);
    }
  }

  async findAll(companyId: number, skip: number, take: number) {
    return this.prisma.model.findMany({
      where: {
        company: companyId,
      },
      include: {
        createdByUserId: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      skip: skip,
      take: take,
    });
  }

  async findAllModelVinMaps(
    skip: number,
    take: number,
    order: string,
    dir: string,
  ) {
    // TODO: find a better way to handle group by and order by via query params
    return await this.prisma.modelVinMap.findMany({
      skip: skip,
      take: take,
      orderBy: {
        id: 'asc',
      },
    });
  }

  async findOne(id: number) {
    const existingModel = await this.prisma.model.findUnique({
      where: {
        id: id,
      },
      include: {
        ModelImageMap: true,
      },
    });
    if (!existingModel) {
      throw Error('model not found');
    }
    // send response to client using websocket
    // this.websocketGateway.sendUpdateToClients({
    //   type: 'model-get',
    //   data: existingModel,
    // });
    // this.websocketGateway.handleEvent('inside model image');
    return existingModel;
  }

  async update(
    id: number,
    updateModelDto: UpdateModelDto,
    req: ExpressRequest,
  ) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }

    const existingModel = await this.prisma.model.findUnique({
      where: { id: id, company: user.company },
    });

    if (!existingModel) {
      throw new NotFoundException('Model with the given ID does not exist');
    }

    if (existingModel.company != user.company) {
      throw new UnauthorizedException(
        'Cannot update a model which does not belong to your company',
      );
    }

    const { modelName, modelCode, modelYear, modelMaker } = updateModelDto;

    const dataToUpdate = {
      modelName: modelName?.trim() || existingModel.modelName,
      modelCode: modelCode?.trim() || existingModel.modelCode,
      modelYear: modelYear ?? existingModel.modelYear,
      modelMaker: modelMaker?.trim() || existingModel.modelMaker,
      updatedBy: user?.id,
      updated_at: new Date(),
    };

    return this.prisma.model.update({
      where: { id },
      data: dataToUpdate,
    });
  }

  remove(id: number) {
    return `This action removes a #${id} model`;
  }

  async createModelVinMap(
    createModelVinMapDto: CreateModelVinMapDto,
    req: ExpressRequest,
  ) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    const newVinMaps = [];
    for (const vin of createModelVinMapDto.vins) {
      console.log('vin is ', vin);
      newVinMaps.push({
        vin: vin,
        model: createModelVinMapDto.modelId, // TODO: replace new Date() with actual date of production consult with client
        production_date: new Date(), // createdBy: user?.id,
        created_at: new Date(),
      });
    }
    const newModelVinMap = await this.prisma.modelVinMap.createMany({
      data: newVinMaps,
    });
    return newModelVinMap;
  }

  async createMultipleModelVinMap(
    createMultipleModelVinMapDto: CreateMultipleModelVinMapDto,
    req: ExpressRequest,
  ) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    const newVinMaps = [];
    for (const vinMapObj of createMultipleModelVinMapDto.modelVinMaps) {
      for (const vinNum of vinMapObj.vins) {
        newVinMaps.push({
          vin: vinNum,
          model: vinMapObj.modelId, // TODO: replace new Date() with actual date of production consult with client
          production_date: new Date(),
          created_at: new Date(),
        });
      }
    }
    const createdVinMaps = await this.prisma.modelVinMap.createMany({
      data: newVinMaps,
    });
    return createdVinMaps;
  }

  async uploadModelImage(modelId: number, items: any, req: ExpressRequest) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    const existingModel = await this.prisma.model.findUnique({
      where: { id: Number(modelId) },
    });
    if (!existingModel) {
      throw new NotFoundException('Model with the given ID does not exist');
    }
    // const uploadedImages: any = [];
    // for (const obj of items) {
    //   console.log('obj is ', obj);
    //TODO: find out what hosting service will be used to store and read the images from
    // const uploadedImage = await this.prisma.modelImageMap.create({
    //   data: {
    //     model: modelId,
    //     view: obj.view,
    //     imageUrl: 'imageurl',
    //   },
    // });
    // uploadedImages.push(uploadedImage);
    // }
    // TODO: images fall under model directory of voice-poc-bucket
    const imageKey = 'model/' + modelId + items.view;
    const uploadImage = await this.s3Service.uploadBuffer(
      imageKey,
      items.file.buffer,
      items.file.mimetype,
    );
    console.log('items', items);
    const uploadedImage: any = await this.prisma.modelImageMap.create({
      data: {
        model: Number(modelId),
        view: items.view,
        imageUrl: uploadImage.url,
      },
    });
    return uploadedImage;
    // return uploadedImages;
  }

  async createModelChecklistITemMap(
    modelId: number,
    createModelViewChecklistItemMapDto: CreateModelChecklistItemMapDto,
    req: ExpressRequest,
  ) {
    const user: any = req?.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    const existingModel = await this.prisma.model.findUnique({
      where: { id: Number(modelId) },
    });
    if (!existingModel) {
      throw new NotFoundException('Model with the given ID does not exist');
    }
    const checklistItemsIds =
      createModelViewChecklistItemMapDto.checklistItems.map(
        (x: any): any => x?.checklistItemId,
      );

    console.log('checklistItemsIds to check are: ', checklistItemsIds);
    const existingChecklistItems = await this.prisma.checklist.findMany({
      where: {
        id: { in: checklistItemsIds },
        model: Number(modelId),
        // view: createModelViewChecklistItemMapDto.view,
      },
    });

    if (checklistItemsIds.length !== existingChecklistItems.length) {
      if (existingChecklistItems.length === 0) {
        throw new NotFoundException(
          'checklist item with id for given model does exist',
        );
      }
      for (const id of checklistItemsIds) {
        if (!existingChecklistItems.find((x: any) => x.id === id)) {
          throw new NotFoundException(
            `checklist item with id ${id} does not exist for given model`,
          );
        }
      }
    }
    console.log('found existing checklist items: ', existingChecklistItems);

    const updatedChecklistItems = [];
    for (const item of existingChecklistItems) {
      for (const dtoItem of createModelViewChecklistItemMapDto.checklistItems) {
        if (item.id === dtoItem.checklistItemId) {
          await this.prisma.checklist.update({
            where: {
              id: item.id,
            },
            data: {
              xCord: dtoItem.xCord,
              yCord: dtoItem.yCord,
            },
          });
          updatedChecklistItems.push(item);
        }
      }
    }
    return updatedChecklistItems;
    //TODO: figure out a way to perform array update
    // const updatedChecklistItems = await this.prisma.checklist.updateMany({
    //   where: {
    //     id: { in: checklistItemsIds },
    //   },
    //   data: [existingChecklistItems],
    // });
    // return updatedChecklistItems;
  }
}
