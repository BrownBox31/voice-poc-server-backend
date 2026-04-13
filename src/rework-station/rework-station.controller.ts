import { Controller, Get } from '@nestjs/common';
import { ReworkStationService } from './rework-station.service';

@Controller('rework-stations')
export class ReworkStationController {
  constructor(
    private readonly reworkStationService: ReworkStationService,
  ) {}

  @Get()
  async getAll() {
    return this.reworkStationService.getAllStations();
  }
}
