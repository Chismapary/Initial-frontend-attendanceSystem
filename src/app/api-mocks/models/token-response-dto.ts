// src/app/core/api-mocks/models/token-response-dto.ts
import { UserInfoDto } from './user-info-dto';

export interface TokenResponseDto {
  accessToken: string;
  refreshToken: string;
  user: UserInfoDto;
}
