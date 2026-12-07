import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import GrowPaymentProviderService from "./service"

export default ModuleProvider(Modules.PAYMENT, {
  services: [GrowPaymentProviderService],
})
