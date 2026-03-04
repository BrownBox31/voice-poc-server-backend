import { AppAbility } from '../../casl/casl-ability.factory/casl-ability.factory';

// object based policy handler implementation
interface IPolicyHandler {
  // console.log("inside IpolicyHandler")
  handle(ability: AppAbility): boolean;
}

// function based policy handler implementation
type PolicyHandlerCallback = (ability: AppAbility) => boolean;

export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
