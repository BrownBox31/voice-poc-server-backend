import { Test, TestingModule } from '@nestjs/testing';
import { DefectmasterController } from './defectmaster.controller';
import { DefectmasterService } from './defectmaster.service';

describe('DefectmasterController', () => {
  let controller: DefectmasterController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DefectmasterController],
      providers: [DefectmasterService],
    }).compile();

    controller = module.get<DefectmasterController>(DefectmasterController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
