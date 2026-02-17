import { Test, TestingModule } from '@nestjs/testing';
import { PvinspectionController } from './pvinspection.controller';
import { PvinspectionService } from './pvinspection.service';

describe('PvinspectionController', () => {
  let controller: PvinspectionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PvinspectionController],
      providers: [PvinspectionService],
    }).compile();

    controller = module.get<PvinspectionController>(PvinspectionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
