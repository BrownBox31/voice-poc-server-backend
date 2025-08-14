// import { SetMetadata } from '@nestjs/common';
// import { AppAbility } from '../../casl/casl-ability.factory/casl-ability.factory';
//
// export const CHECK_POLICIES_KEY = 'check_policy';
// export type PolicyHandler = (ability: AppAbility) => boolean;
//
// export const CheckPolicies = (...handlers: PolicyHandler[]) =>
//   SetMetadata(CHECK_POLICIES_KEY, handlers);

import { SetMetadata } from '@nestjs/common';
import { PolicyHandler } from '../guards/policy.guard.handler';

export const CHECK_POLICIES_KEY = 'check_policy';
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
  SetMetadata(CHECK_POLICIES_KEY, handlers);
