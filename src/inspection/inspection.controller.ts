// import { Multer } from 'multer';
import * as fs from 'fs';
import { Response } from 'express';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Request,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { InspectionService } from './inspection.service';
import { UpdateInspectionDto } from './dto/update-inspection.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { PoliciesGuard } from '../auth/guards/policies.guard';
import { CheckPolicies } from '../auth/decorators/policy.decorator';
import {
  Action,
  Subjects,
} from '../casl/casl-ability.factory/casl-ability.factory';
import { Request as ExpressRequest } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreateInspectionDto } from './dto/create-inspection.dto';
import { CreatePassOrFailedInspectionDto } from './dto/create-pass-failed-inspection.dto';
import { CreateGroupInspectionDto } from './dto/create-group-inspection.dto';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { VoiceService } from 'src/utils/pythonstt.service';
import path from 'path';

@UseGuards(JwtAuthGuard, PoliciesGuard)
@Controller('inspection')
export class InspectionController {
  constructor(private readonly inspectionService: InspectionService,
    private readonly voiceService:VoiceService
  ) {}

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  // @Get('all')
  // findAll(@Query() queryParams: Record<string, any>, @Req() req: Request) {
  //   try {
  //     let take = 200;
  //     let skip = 0;
  //        const search = queryParams.search || '';
  //     if (queryParams.take) {
  //       take = Number(queryParams.take);
  //     }
  //     if (queryParams.skip) {
  //       skip = Number(queryParams.skip);
  //     }
  //     return this.inspectionService.getAllInspections(skip, take,search);
  //   } catch (error) {
  //     console.log('error in find all inspections');
  //     return error;
  //   }
  // }
  @Get('all')
findAll(@Query() queryParams: Record<string, any>) {
  try {
    const take = queryParams.take ? Number(queryParams.take) : 50;
    const skip = queryParams.skip ? Number(queryParams.skip) : 0;
    const search = queryParams.search || '';

    return this.inspectionService.getAllInspections(
      skip,
      take,
      search
    );
  } catch (error) {
    console.log('error in find all inspections', error);
    throw error;
  }
}

  //
  // @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  // @Post('create/passed')
  // create(
  //   @Body() createPassedInspectionDto: CreatePassedInspectionDto,
  //   @Request() req: ExpressRequest,
  // ) {
  //   return this.inspectionService.create(createPassedInspectionDto, req);
  // }

  // @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  // @UseInterceptors(
  //   FileFieldsInterceptor([
  //     { name: 'failureImages' },
  //     { name: 'descriptionAudio' },
  //   ]),
  // )

  //  Create a failed inspection
  // @Post('create/failed')
  // createFailedInspection(
  //   @Body() createFailedInspectionDto: CreateFailedInspectionDto,
  //   @Request() req: ExpressRequest,
  //   @UploadedFiles()
  //   files: {
  //     failureImages?: Express.Multer.File[];
  //     descriptionAudio?: Express.Multer.File;
  //   },
  // ) {
  //   console.log('created failed inspection dto', createFailedInspectionDto);
  //   return this.inspectionService.createFailedInspection(
  //     createFailedInspectionDto,
  //     req,
  //     files.failureImages,
  //     files.descriptionAudio,
  //   );
  // }

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  @UseInterceptors(FileInterceptor('descriptionAudio'))
  @Post('create')
  create(
    @Body() createInspectionDto: CreatePassOrFailedInspectionDto,
    @Request() req: ExpressRequest,
    @UploadedFile() descriptionAudio: Express.Multer.File,
    // @Query('denoise') denoise?: false,
  ) {
    let enableDenoise = false;
    // if (denoise == true) {
    //   enableDenoise = true
    // }
    return this.inspectionService.create(
      createInspectionDto,
      req,
      descriptionAudio,
      enableDenoise,
    );
  }

  // TODO: not-realtime inspection processing
  // TODO: add checkpolicies here

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  // @FileFieldsInterceptor(
  //   FileFieldsInterceptor(File)
  // )
  // @UseInterceptors(AnyFilesInterceptor())
  @UseInterceptors(FileInterceptor('descriptionAudio'))
  @Post('create-inspection')
  CreateInspection(
    @Body() createInspectionDto: CreateInspectionDto,
    @Request() req: ExpressRequest,
    @UploadedFile() descriptionAudio: Express.Multer.File,
    @Query('denoise') denoise?: string,
  ) {
    console.log('inside create-inspection');
    console.log('dto is ', createInspectionDto);
    // return 'here';
    if (!descriptionAudio) {
      throw new BadRequestException(' Audio file is required');
    }
    return this.inspectionService.createPOCInspection(
      createInspectionDto,
      req,
      descriptionAudio,
      denoise === 'false',
    );
  }

  @CheckPolicies((ability) => ability.can(Action.create, Subjects.Inspection))
  @UseInterceptors(FileInterceptor('descriptionAudio'))
  @Post('create-group-inspection')
  CreateGroupInspection(
    @Body() createGroupInspectionDto: CreateGroupInspectionDto,
    @Request() req: ExpressRequest,
    @UploadedFile() descriptionAudio?: Express.Multer.File,
    @Query('denoise') denoise?: string,
  ) {
    console.log('inside create group inspection');
    console.log('dto is', createGroupInspectionDto);
    // return 0;
    return this.inspectionService.createGroupInspection(
      createGroupInspectionDto,
      req,
      descriptionAudio,
    );
  }

  @Get('s3')
  getObject() {
    return this.inspectionService.getS3Object();
  }

  // @Get('download/:key')
  // async downloadFile(@Param('key') key: string, @Res() res: Response) {
  //   try {
  //     const fileBuffer = await this.s3Service.getObject(key);
  //
  //     // Set headers to inform the browser about the file type and download behavior
  //     res.set({
  //       'Content-Type': 'application/octet-stream', // You can set this to a more specific mime type if needed
  //       'Content-Disposition': `attachment; filename="${key}"`, // Forces download with original filename
  //       'Content-Length': fileBuffer.length, // Set the correct length for the file
  //     });
  //
  //     // Send the file buffer as the response
  //     res.send(fileBuffer);
  //
  //   } catch (error) {
  //     res.status(500).send('Error downloading file');
  //   }
  // }

  @CheckPolicies((ability) => ability.can(Action.read, Subjects.Inspection))
  @Get('vin')
  findOne(@Param('vin') vin: string) {
    return this.inspectionService.findOne(vin);
  }

  @CheckPolicies((ability) => ability.can(Action.update, Subjects.Inspection))
  @Patch(':id')
  // TODO: this endpoint may also require file upload
  // @UseInterceptors(
  //   FilesInterceptor('file', 1, {
  //     // storage: multer.memoryStorage(), // find out what this does
  //     fileFilter: (req, file, cb) => {
  //       if (
  //         !['image/jpeg', 'image/png', 'audio/mpeg', 'audio/wav'].includes(
  //           file.mimetype,
  //         )
  //       ) {
  //         return cb(new BadRequestException('Invalid file type'), false);
  //       }
  //       cb(null, true);
  //     },
  //   }),
  // )
  update(
    @Param('id') id: string,
    @Body() updateInspectionDto: UpdateInspectionDto,
    // @UploadedFile() files: Express.Multer.File[],
  ) {
    // console.log('file found in update is ', files);
    return this.inspectionService.update(+id, updateInspectionDto);
  }

  @CheckPolicies((ability) => ability.can(Action.delete, Subjects.Inspection))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.inspectionService.remove(+id);
  }
}
