export class CreateResolutionTrailDto {
  // @IsInt()
  inspectionIssueId: number;

  // @IsString()
  action_type: string; // Could be 'PART_REPLACED', 'RETESTED', etc.

  // @IsOptional()
  // @IsString()
  description?: string;

  // @IsOptional()
  // @IsArray()
  // @IsString({ each: true })
  attachment_urls?: string[];

  // @IsOptional()
  // @IsString()
  voice_clip_url?: string;
}
