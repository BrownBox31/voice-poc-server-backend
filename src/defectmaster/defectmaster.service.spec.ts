import { Test, TestingModule } from '@nestjs/testing';
import { DefectmasterService } from './defectmaster.service';

describe('DefectmasterService', () => {
  let service: DefectmasterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DefectmasterService],
    }).compile();

    service = module.get<DefectmasterService>(DefectmasterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
