import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { UpdateChecklistDto } from './dto/update-checklist.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request as ExpressRequest } from 'express';
/**
 * enums and other types for prisma must be imported from @prisma/client
 * instead of the schema file in which they are defined
 */
import { ViewDirection } from '@prisma/client';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';

// import { WebsocketGateway } from 'src/websocket/websocket.gateway';

@Injectable()
export class ChecklistService {
  constructor(
    private prisma: PrismaService,
    // private websocketGateway: WebsocketGateway,
  ) {}

  // TODO: refactor this service into a transactional manner
  //     where if any of these insertions fail
  //     do not add any of the checklist items to the DB
  //     @param createChecklistDto
  //     @param req

  /**
   * @param createChecklistDto
   * @param req
   */
  async create(createChecklistDto: CreateChecklistDto, req: ExpressRequest) {
    const user: any = req?.user;
    if (!user) {
      throw new Error('User not found in request');
    }
    console.log('on 28');
    const parentChecklistItems = [];
    const otherChecklistItems = [];
    let parentChecklistItem = null;
    const sortedChecklistItems = createChecklistDto.checklist.sort(
      (a, b) => a.order - b.order,
    );

    // At least one parent element is required before checklist can be created
    if (!sortedChecklistItems.some((element) => element.isParent === true)) {
      throw new BadRequestException('at least one parent element is required');
    }
    // create parent checklist item
    for (const checklistItem of sortedChecklistItems) {
      if (checklistItem?.isParent) {
        if (!this.findDirectionInEnum(checklistItem.view.toUpperCase())) {
          console.log('view direction is wrong');
          throw new BadRequestException(
            "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
          );
        }
        const viewDir: ViewDirection =
          ViewDirection[
            checklistItem.view.toUpperCase() as keyof typeof ViewDirection
          ];
        const parentChecklist = await this.prisma.checklist.create({
          data: {
            item_name: checklistItem?.itemName,
            description: checklistItem?.itemDescription,
            model: createChecklistDto?.modelId,
            view: viewDir,
            group: checklistItem?.group,
            order: checklistItem?.order,
            isParent: true,
            created_at: new Date(),
            createdBy: user?.id,
          },
        });
        parentChecklistItems.push(parentChecklist);
        parentChecklistItem = parentChecklist;
      }
    }

    //Create child checklist items and associate them with their parent
    for (const checklistItem of sortedChecklistItems) {
      if (!checklistItem?.isParent) {
        console.log('at 78');
        const parent = parentChecklistItem?.id;
        if (parent) {
          const childChecklistItem = await this.createChecklistItem(
            checklistItem,
            user.id,
            false,
            parent,
            createChecklistDto.modelId,
          );
          otherChecklistItems.push(childChecklistItem);
        }
      }
    }

    return {
      parentChecklistItems,
      otherChecklistItems,
    };
  }

  /**
   *
   * @param createChecklistItemDto
   * @param req
   */
  async createSingleChecklistItem(
    createChecklistItemDto: CreateChecklistItemDto,
    req: ExpressRequest,
  ) {
    console.log('inside createSingleChecklistItem', createChecklistItemDto);
    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }
    const user: any = req.user;
    const newChecklistItem = await this.createChecklistItem(
      createChecklistItemDto,
      user?.id,
      createChecklistItemDto.isParent,
      createChecklistItemDto.parentId,
      createChecklistItemDto.modelId,
    );
    return newChecklistItem;
  }

  findAll() {
    return `This action returns all checklist`;
  }

  /**
   *
   * @param modelId
   * @param view
   */
  async findOne(vinNumber: string, view: string) {
    if (!this.findDirectionInEnum(view.toUpperCase())) {
      throw new BadRequestException(
        'view must be one of  LEFT, RIGHT, TOP, BOTTOM',
      );
    }
    console.log("modelId", vinNumber)
    const viewEnum =
      ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];
    const modelVinMap = await this.prisma.modelVinMap.findFirstOrThrow({
      where: {
        vin: String(vinNumber),
      },
    });
    const modelChecklist = await this.prisma.checklist.findMany({
      where: {
        model: modelVinMap.model,
        view: viewEnum,
      },
      orderBy: {
        group: 'asc',
      },
    });
    // const modelImage = await this.prisma.modelImageMap.findFirst({
    //   where: {
    //     model: modelVinMap.model,
    //     view: viewEnum,
    //   },
    // });
    // Websocket demo poc not required to use this endpoint
    // this.websocketGateway.sendUpdateToClients({
    //   type: 'checklist-get',
    //   modelChecklist: modelChecklist,
    //   modelImage: modelImage,
    // });
    return modelChecklist;
  }

  /**
   *
   * @param id
   * @param updateChecklistDto
   * @param req
   */
  async updateChecklistItem(
    id: number,
    updateChecklistDto: UpdateChecklistDto,
    req: ExpressRequest,
  ) {
    // return `This action updates a #${id} checklist`;
    const user: any = req?.user;
    if (!user) {
      throw new Error('User not found in request');
    }
    const existingChecklistItem = await this.prisma.checklist.findUnique({
      where: { id },
    });

    if (!existingChecklistItem) {
      throw new NotFoundException(
        'Checklist item with the given ID does not exist',
      );
    }
    console.log('existingChecklistItem is ', updateChecklistDto);
    const { itemName, itemDescription, group, order, isParent, modelId, view } =
      updateChecklistDto;

    if (!this.findDirectionInEnum(view.toUpperCase())) {
      throw new BadRequestException(
        "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
      );
    }
    const viewDir: ViewDirection =
      ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

    const dataToUpdate = {
      item_name: itemName?.trim() || existingChecklistItem.item_name,
      description: itemDescription?.trim() || existingChecklistItem.description,
      group: group?.trim() || existingChecklistItem.group,
      order: order || existingChecklistItem.order,
      isParent: isParent || existingChecklistItem.isParent,
      model: modelId || existingChecklistItem.model,
      view: viewDir || existingChecklistItem.view,
      updatedBy: user?.id,
      updated_at: new Date(),
    };

    return this.prisma.checklist.update({
      where: { id },
      data: dataToUpdate,
    });
  }

  /**
   * not implemented
   * @param id
   */
  remove(id: number) {
    return `This action removes a #${id} checklist`;
  }

  /**
   * find direction in viewDirectionEnum
   * used in validation
   * @param direction
   */
  findDirectionInEnum(direction: string) {
    if (!direction) {
      throw Error('direction is required');
    }
    return (<any>Object).values(ViewDirection).includes(direction);
  }

  /**
   * helper method to create checklist item(s)
   * @param checklistItem
   * @param userId
   * @param isParent
   * @param parentId
   * @param modelId
   * @private
   */
  private async createChecklistItem(
    checklistItem: any,
    userId: number,
    isParent: boolean,
    parentId: number,
    modelId: number,
  ) {
    // console.log('inside createchecklistitem', checklistItem);
    if (!this.findDirectionInEnum(checklistItem?.view?.toUpperCase())) {
      throw new BadRequestException(
        "view must be one of  'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
      );
    }
    const viewDir: ViewDirection =
      ViewDirection[
        checklistItem.view.toUpperCase() as keyof typeof ViewDirection
      ];
    return await this.prisma.checklist.create({
      data: {
        item_name: checklistItem?.itemName,
        description: checklistItem?.itemDescription,
        model: modelId,
        view: viewDir,
        group: checklistItem?.group,
        order: checklistItem?.order,
        isParent: isParent,
        created_at: new Date(),
        createdBy: userId,
        parentId: parentId,
      },
    });
  }
}
