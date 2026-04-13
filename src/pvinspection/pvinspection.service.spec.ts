import { Test, TestingModule } from '@nestjs/testing';
import { PvinspectionService } from './pvinspection.service';

describe('PvinspectionService', () => {
  let service: PvinspectionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PvinspectionService],
    }).compile();

    service = module.get<PvinspectionService>(PvinspectionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
