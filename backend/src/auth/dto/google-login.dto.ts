import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** Google Identity Services-ийн "credential" (ID token) */
export class GoogleLoginDto {
  @IsString()
  @MinLength(20)
  @MaxLength(4096)
  credential: string;

  /** Frontend-ийн localStorage дахь төхөөрөмжийн UUID (LoginDto-той ижил) */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Matches(/^[A-Za-z0-9_-]+$/)
  deviceId?: string;
}
