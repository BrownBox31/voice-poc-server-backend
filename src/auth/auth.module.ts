import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';
import { JwtModule } from '@nestjs/jwt';
// import { JwtStrategy } from './strategies/jwt.strategy';
import { PoliciesGuard } from './guards/policies.guard';
import { JwtAuthGuard } from './guards/jwt.auth.guard';
import { CaslAbilityFactory } from '../casl/casl-ability.factory/casl-ability.factory';
import { PassportModule } from '@nestjs/passport';

@Module({
  imports: [
    CaslModule,
    JwtModule.register({
      global: true,
      secret: process.env.ACCESS_TOKEN_SECRET,
      signOptions: { expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN },
    }),
    PassportModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PrismaService,
    // JwtStrategy,
    JwtAuthGuard,
    CaslAbilityFactory,
    PoliciesGuard,
  ],
  exports: [AuthService, JwtAuthGuard, PoliciesGuard],
})
export class AuthModule {}
