//Import necessary infrastructure modules and all top-level modules for initialisation

import Logger from "./services/infrastructure/logger/Logger.js"
import ServerBus from "./services/infrastructure/bus/ServerBus.js"
import ResourceManager from "./services/infrastructure/resources/Resources.js"
import ServiceManager from "./services/ServiceManager.js"
import dotenv from "dotenv"
import DiscordControl from "./server/dork/discord/DiscordMain.js"

dotenv.configDotenv({path: ".env"});

//start resource manager
const Resources = new ResourceManager()

//start logger and assign logging function to resource manager
Logger.init(ServerBus,Resources);
Resources.assignLogger(Logger.log);

//start service manager
await ServiceManager.init(Logger.log,Resources, ServerBus)

//start dork
DiscordControl.init(Logger.log, Resources, ServiceManager, ServerBus)