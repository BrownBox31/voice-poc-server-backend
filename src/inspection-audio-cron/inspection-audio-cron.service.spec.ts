import { Test, TestingModule } from '@nestjs/testing';
import { InspectionAudioCronService } from './inspection-audio-cron.service';

describe('InspectionAudioCronService', () => {
  let service: InspectionAudioCronService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InspectionAudioCronService],
    }).compile();

    service = module.get<InspectionAudioCronService>(InspectionAudioCronService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
